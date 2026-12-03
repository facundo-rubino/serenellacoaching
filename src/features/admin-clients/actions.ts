"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/features/admin-auth";
import { formString, nullableFormString, optionalUuid } from "@/features/admin-shell";
import { localDate } from "@/shared/lib/dates";
import { sendEmail } from "@/shared/lib/email";
import { intakeMessage, surveyMessage } from "./model/messages";

// Server actions of the clients screens (spec 009: moved from src/lib/admin/actions.ts as is).

const referralSourceSchema = z
  .enum([
    "recomendacion",
    "instagram",
    "facebook",
    "google",
    "sitio_web",
    "hotmart",
    "anuncio",
    "otro",
  ])
  .nullable();
const optionalDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable();

function clientPayload(formData: FormData) {
  const email = nullableFormString(formData, "email");

  return {
    full_name: z.string().min(1, "Escribí el nombre.").parse(formString(formData, "full_name")),
    phone: nullableFormString(formData, "phone"),
    email: z.string().email("El email no parece válido.").nullable().parse(email),
    city: nullableFormString(formData, "city"),
    area: nullableFormString(formData, "area"),
    birth_date: optionalDateSchema.parse(nullableFormString(formData, "birth_date")),
    referral_source: referralSourceSchema.parse(nullableFormString(formData, "referral_source")),
    referred_by: optionalUuid(formData, "referred_by"),
    first_visit_date: optionalDateSchema.parse(nullableFormString(formData, "first_visit_date")),
    notes: nullableFormString(formData, "notes"),
    whatsapp_opt_out: formData.get("whatsapp_opt_out") === "on",
    country: z
      .string()
      .regex(/^[A-Z]{2}$/)
      .nullable()
      .parse(nullableFormString(formData, "country")),
    region: nullableFormString(formData, "region"),
    tags: parseTags(formString(formData, "tags")),
  };
}

function parseTags(value: string) {
  return [
    ...new Set(
      value
        .split(/[,;]/)
        .map((tag) => tag.trim().slice(0, 40))
        .filter(Boolean),
    ),
  ].slice(0, 30);
}

// Aceptar guarda la fecha (la primera vez); destildar registra la baja, sin borrar el historial.
function marketingFields(
  formData: FormData,
  current?: { marketing_consent_at: string | null; marketing_opt_out_at: string | null },
) {
  const now = new Date().toISOString();
  const accepted = formData.get("marketing_consent") === "on";
  const wasAccepted = Boolean(current?.marketing_consent_at && !current.marketing_opt_out_at);
  if (accepted) {
    return {
      marketing_consent_at: wasAccepted ? current!.marketing_consent_at : now,
      marketing_opt_out_at: null,
    };
  }
  return { marketing_opt_out_at: wasAccepted ? now : (current?.marketing_opt_out_at ?? null) };
}

export async function createClientAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const consent = formData.get("consent") === "on";
  const { data, error } = await supabase
    .from("clients")
    .insert({
      ...clientPayload(formData),
      ...marketingFields(formData),
      consent_at: consent ? new Date().toISOString() : null,
    })
    .select("id")
    .single<{ id: string }>();
  if (error) throw error;
  revalidatePath("/admin/clientes");
  redirect(`/admin/clientes/${data.id}`);
}

export async function updateClientAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = z.string().uuid().parse(formString(formData, "id"));
  const consent = formData.get("consent") === "on";
  const { data: current, error: readError } = await supabase
    .from("clients")
    .select("consent_at, marketing_consent_at, marketing_opt_out_at")
    .eq("id", id)
    .single<{
      consent_at: string | null;
      marketing_consent_at: string | null;
      marketing_opt_out_at: string | null;
    }>();
  if (readError) throw readError;

  const consentAt = consent ? (current.consent_at ?? new Date().toISOString()) : null;
  const { error } = await supabase
    .from("clients")
    .update({
      ...clientPayload(formData),
      ...marketingFields(formData, current),
      consent_at: consentAt,
    })
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/admin/clientes");
  revalidatePath(`/admin/clientes/${id}`);
}

export async function setClientArchivedAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = z.string().uuid().parse(formString(formData, "id"));
  const archive = formString(formData, "archive") === "true";
  const { error } = await supabase
    .from("clients")
    .update({ archived_at: archive ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/admin/clientes");
  revalidatePath(`/admin/clientes/${id}`);
}

function sessionPayload(formData: FormData) {
  const amount = nullableFormString(formData, "amount")?.replace(",", ".") ?? null;

  return {
    session_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Elegí la fecha.")
      .parse(formString(formData, "session_date")),
    modality: z
      .enum(["presencial", "online"])
      .parse(formString(formData, "modality") || "presencial"),
    amount: z.coerce.number().min(0, "El monto no puede ser negativo.").nullable().parse(amount),
    paid: formData.get("paid") === "on",
    notes: nullableFormString(formData, "notes"),
  };
}

export async function createSessionAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const clientId = z.string().uuid("Elegí un cliente.").parse(formString(formData, "client_id"));
  const therapyId = optionalUuid(formData, "therapy_id");
  let therapyLabel = nullableFormString(formData, "therapy_label");

  if (therapyId) {
    const { data: therapy, error: therapyError } = await supabase
      .from("content_items")
      .select("title")
      .eq("id", therapyId)
      .eq("type", "therapy")
      .single<{ title: string }>();
    if (therapyError) throw new Error("Esa terapia no existe.");
    therapyLabel = therapy.title;
  } else if (!therapyLabel) {
    throw new Error("Elegí la terapia.");
  }

  const { error } = await supabase.from("client_sessions").insert({
    client_id: clientId,
    therapy_id: therapyId,
    therapy_label: therapyLabel,
    ...sessionPayload(formData),
  });
  if (error) throw error;
  revalidatePath("/admin/clientes", "layout");
}

export async function markPurchaseSessionDoneAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = z.string().uuid().parse(formString(formData, "id"));
  const { data: purchase, error: readError } = await supabase
    .from("client_purchases")
    .select("client_id, product_label, session_id")
    .eq("id", id)
    .single<{ client_id: string; product_label: string; session_id: string | null }>();
  if (readError) throw readError;
  if (purchase.session_id) return;

  const sessionId = randomUUID();
  const { error } = await supabase.from("client_sessions").insert({
    id: sessionId,
    client_id: purchase.client_id,
    therapy_label: purchase.product_label,
    session_date: localDate(),
    modality: "online",
    paid: true,
  });
  if (error) throw error;
  const { error: linkError } = await supabase
    .from("client_purchases")
    .update({ session_id: sessionId })
    .eq("id", id);
  if (linkError) {
    await supabase.from("client_sessions").delete().eq("id", sessionId);
    throw linkError;
  }
  revalidatePath("/admin/clientes", "layout");
}

export async function createSessionAndOpenClientAction(formData: FormData) {
  await createSessionAction(formData);
  redirect(`/admin/clientes/${formData.get("client_id")}`);
}

export async function deleteSessionAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = z.string().uuid().parse(formString(formData, "id"));
  const { error } = await supabase.from("client_sessions").delete().eq("id", id);
  if (error) throw error;
  revalidatePath("/admin/clientes", "layout");
}

export async function emailClientLinkAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const kind = z.enum(["ficha", "encuesta"]).parse(formString(formData, "kind"));
  const id = z.string().uuid().parse(formString(formData, "id"));

  let person: { full_name: string; email: string | null } | null = null;
  let text = "";
  if (kind === "ficha") {
    const { data } = await supabase
      .from("clients")
      .select("full_name,email,intake_token")
      .eq("id", id)
      .maybeSingle<{ full_name: string; email: string | null; intake_token: string }>();
    person = data;
    if (data) text = intakeMessage(data.full_name, data.intake_token);
  } else {
    const { data } = await supabase
      .from("client_sessions")
      .select("survey_token,clients(full_name,email)")
      .eq("id", id)
      .maybeSingle<{
        survey_token: string;
        clients: { full_name: string; email: string | null };
      }>();
    person = data?.clients ?? null;
    if (data) text = surveyMessage(data.clients.full_name, data.survey_token);
  }
  if (!person) throw new Error("No encontré a esa persona.");
  if (!person.email) throw new Error("Esta persona no tiene email cargado.");

  const sent = await sendEmail({
    to: person.email,
    subject: kind === "ficha" ? "Tu ficha antes del encuentro" : "¿Cómo te sentiste?",
    text,
  });
  if (!sent) throw new Error("No se pudo enviar el mail. Mandalo por WhatsApp.");
}
