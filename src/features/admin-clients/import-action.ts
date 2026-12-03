"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/features/admin-auth";
import {
  clientKey,
  fillPatch,
  parseImport,
  planImport,
  type ClientFillable,
  type ExistingClient,
  type ImportFormat,
  type ImportIssue,
} from "./model/import-clients";

// Spec 007 (moved here by spec 009). El navegador lee el archivo y manda las filas; acá se vuelve a interpretar todo
// (no confiamos en lo que arme el navegador). Sin transacción: cada paso es idempotente,
// así que si algo falla a mitad de camino se puede volver a subir el mismo archivo.

const rowsSchema = z
  .array(z.array(z.union([z.string().max(4000), z.number(), z.boolean(), z.null()])).max(80))
  .min(2, "El archivo está vacío.")
  .max(5001, "El archivo tiene demasiadas filas (máximo 5000).");

export type ImportResult = {
  error?: string;
  format?: ImportFormat | null;
  newClients: number;
  updatedClients: number;
  newPurchases: number;
  newSessions: number;
  issues: ImportIssue[];
  done: boolean;
};

const BATCH = 200;
const chunks = <T>(items: T[]) =>
  Array.from({ length: Math.ceil(items.length / BATCH) }, (_, i) =>
    items.slice(i * BATCH, (i + 1) * BATCH),
  );
const clientColumns =
  "id, email, phone_wa, phone, country, region, city, referral_source, acquisition_campaign, first_visit_date, notes, tags";
type DbClient = ExistingClient & ClientFillable;

export async function importClientsAction(input: {
  rows: unknown;
  confirm: boolean;
  sessionsDone: boolean;
}): Promise<ImportResult> {
  const empty: ImportResult = {
    newClients: 0,
    updatedClients: 0,
    newPurchases: 0,
    newSessions: 0,
    issues: [],
    done: false,
  };
  const rows = rowsSchema.safeParse(input.rows);
  if (!rows.success)
    return { ...empty, error: rows.error.issues[0]?.message ?? "No pude leer el archivo." };

  const parsed = parseImport(rows.data);
  if (!parsed.format)
    return { ...empty, format: null, issues: parsed.issues, error: parsed.issues[0]?.message };
  if (parsed.clients.length === 0)
    return {
      ...empty,
      format: parsed.format,
      issues: parsed.issues,
      error: "No encontré clientes para agregar.",
    };

  const { supabase } = await requireAdmin();

  // Clientes que ya existen (la base es chica: se trae completa, de a 1000).
  const existing: DbClient[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("clients")
      .select(clientColumns)
      .order("id")
      .range(from, from + 999);
    if (error) throw error;
    existing.push(...((data ?? []) as DbClient[]));
    if (!data || data.length < 1000) break;
  }
  const plan = planImport(parsed.clients, existing);
  const byId = new Map(existing.map((c) => [c.id, c]));
  const updates = plan.update
    .map(({ id, client }) => ({ id, client, patch: fillPatch(byId.get(id)!, client) }))
    .filter((u) => Object.keys(u.patch).length > 0);

  // Compras que ya estaban cargadas no se repiten.
  const purchases = parsed.clients.flatMap((client) =>
    client.purchases.map((purchase) => ({ client, purchase })),
  );
  const known = new Set<string>();
  for (const ids of chunks(purchases.map((p) => p.purchase.external_id))) {
    const { data, error } = await supabase
      .from("client_purchases")
      .select("external_id")
      .eq("source", "hotmart")
      .in("external_id", ids);
    if (error) throw error;
    for (const row of data ?? []) known.add(row.external_id as string);
  }
  const newPurchases = purchases.filter((p) => !known.has(p.purchase.external_id));
  const preview: ImportResult = {
    ...empty,
    format: parsed.format,
    newClients: plan.create.length,
    updatedClients: updates.length,
    newPurchases: newPurchases.length,
    newSessions: input.sessionsDone ? newPurchases.length : 0,
    issues: parsed.issues,
  };
  if (!input.confirm) return preview;

  // 1. Clientes nuevos.
  const idByKey = new Map<string, string>();
  for (const c of existing) {
    const key = clientKey(c);
    if (key) idByKey.set(key, c.id);
  }
  for (const { id, client } of plan.update) idByKey.set(clientKey(client)!, id);
  for (const batch of chunks(plan.create)) {
    const { data, error } = await supabase
      .from("clients")
      .insert(
        batch.map((c) => ({
          full_name: c.full_name,
          email: c.email,
          phone: c.phone,
          country: c.country,
          region: c.region,
          city: c.city,
          referral_source: c.referral_source,
          acquisition_campaign: c.acquisition_campaign,
          first_visit_date: c.first_visit_date,
          tags: c.tags,
          notes: c.notes,
        })),
      )
      .select("id, email, phone_wa");
    if (error) throw error;
    for (const c of data ?? []) idByKey.set(clientKey(c as ExistingClient)!, c.id as string);
  }

  // 2. Completar los que ya estaban.
  for (const { id, patch } of updates) {
    const { error } = await supabase.from("clients").update(patch).eq("id", id);
    if (error) throw error;
  }

  // 3. Sesiones (si ya se hicieron) y compras. Si fallan las compras, se borran esas sesiones.
  for (const batch of chunks(newPurchases)) {
    const rowsToInsert = batch.map(({ client, purchase }) => ({
      ...purchase,
      client_id: idByKey.get(clientKey(client)!)!,
      session_id: input.sessionsDone ? randomUUID() : null,
    }));
    const sessions = rowsToInsert
      .filter((p) => p.session_id)
      .map((p) => ({
        id: p.session_id,
        client_id: p.client_id,
        therapy_label: p.product_label,
        session_date: p.purchased_at.slice(0, 10),
        modality: "online",
        paid: true,
        notes: "Importada de Hotmart.",
      }));
    if (sessions.length) {
      const { error } = await supabase.from("client_sessions").insert(sessions);
      if (error) throw error;
    }
    const { error } = await supabase.from("client_purchases").insert(rowsToInsert);
    if (error) {
      if (sessions.length)
        await supabase
          .from("client_sessions")
          .delete()
          .in(
            "id",
            sessions.map((s) => s.id),
          );
      throw error;
    }
  }

  revalidatePath("/admin/clientes", "layout");
  return { ...preview, done: true };
}
