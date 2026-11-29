import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { waPhone } from "@/lib/admin/clients";
import { firstName, intakeUrl, surveyUrl } from "@/lib/admin/messages";
import { sendTemplate } from "./cloud";

type OutboxItem = {
  id: string;
  kind: "ficha" | "encuesta" | "acuse" | "curso" | "alerta";
  ref_id: string;
  send_at: string;
  attempts: number;
};

type Plan = { to: string; template: string; params: string[]; label: string } | { skip: string };

const MAX_ATTEMPTS = 3;
const STALE_MS = 48 * 60 * 60 * 1000;

type Person = {
  full_name: string;
  phone_wa: string | null;
  whatsapp_opt_out: boolean;
  archived_at: string | null;
};

const unreachable = (person: Person | null | undefined) =>
  !person
    ? "La persona ya no existe"
    : person.archived_at
      ? "Cliente archivado"
      : person.whatsapp_opt_out
        ? "Pidió no recibir mensajes"
        : !person.phone_wa
          ? "Sin WhatsApp"
          : null;

async function plan(supabase: SupabaseClient, item: OutboxItem): Promise<Plan> {
  if (Date.now() - new Date(item.send_at).getTime() > STALE_MS)
    return { skip: "Se atrasó más de 48 h" };

  if (item.kind === "ficha") {
    const { data: client } = await supabase
      .from("clients")
      .select("full_name,phone_wa,whatsapp_opt_out,archived_at,intake_token,intake_completed_at")
      .eq("id", item.ref_id)
      .maybeSingle<Person & { intake_token: string; intake_completed_at: string | null }>();
    const reason =
      unreachable(client) ?? (client?.intake_completed_at ? "Ya completó la ficha" : null);
    if (reason || !client) return { skip: reason ?? "" };
    return {
      to: client.phone_wa!,
      template: "ficha_admision",
      params: [firstName(client.full_name), intakeUrl(client.intake_token)],
      label: "Ficha de admisión",
    };
  }

  if (item.kind === "encuesta" || item.kind === "alerta") {
    const { data: session } = await supabase
      .from("client_sessions")
      .select(
        "survey_token,survey_score,survey_comment,survey_answered_at,clients(full_name,phone_wa,whatsapp_opt_out,archived_at)",
      )
      .eq("id", item.ref_id)
      .maybeSingle<{
        survey_token: string;
        survey_score: number | null;
        survey_comment: string | null;
        survey_answered_at: string | null;
        clients: Person;
      }>();
    if (!session) return { skip: "La sesión ya no existe" };

    if (item.kind === "alerta") {
      const { data: settings } = await supabase
        .from("whatsapp_settings")
        .select("alert_phone")
        .maybeSingle<{ alert_phone: string | null }>();
      const to = waPhone(settings?.alert_phone ?? null);
      if (!to) return { skip: "Falta el WhatsApp para avisos" };
      return {
        to,
        template: "alerta_opinion",
        params: [
          session.clients.full_name,
          String(session.survey_score ?? "?"),
          session.survey_comment?.slice(0, 500) || "(sin comentario)",
        ],
        label: "Aviso de opinión baja",
      };
    }

    const reason =
      unreachable(session.clients) ??
      (session.survey_answered_at ? "Ya respondió la encuesta" : null);
    if (reason) return { skip: reason };
    return {
      to: session.clients.phone_wa!,
      template: "encuesta_sesion",
      params: [firstName(session.clients.full_name), surveyUrl(session.survey_token)],
      label: "Encuesta de la sesión",
    };
  }

  const { data: inquiry } = await supabase
    .from("inquiries")
    .select("full_name,phone_wa,course_label")
    .eq("id", item.ref_id)
    .maybeSingle<{ full_name: string; phone_wa: string | null; course_label: string | null }>();
  if (!inquiry?.phone_wa) return { skip: "Sin WhatsApp" };
  const { count } = await supabase
    .from("clients")
    .select("id", { count: "exact", head: true })
    .eq("phone_wa", inquiry.phone_wa)
    .eq("whatsapp_opt_out", true);
  if (count) return { skip: "Pidió no recibir mensajes" };

  return item.kind === "curso" && inquiry.course_label
    ? {
        to: inquiry.phone_wa,
        template: "info_curso",
        params: [firstName(inquiry.full_name), inquiry.course_label],
        label: `Acuse de consulta: ${inquiry.course_label}`,
      }
    : {
        to: inquiry.phone_wa,
        template: "acuse_consulta",
        params: [firstName(inquiry.full_name)],
        label: "Acuse de consulta",
      };
}

export async function processOutbox(supabase: SupabaseClient) {
  const { data: items, error } = await supabase.rpc("claim_whatsapp_outbox", { batch_size: 20 });
  if (error) throw error;

  const result = { sent: 0, skipped: 0, failed: 0, retry: 0 };
  for (const item of (items ?? []) as OutboxItem[]) {
    const next = await plan(supabase, item).catch((planError: unknown) => ({
      skip: `Error: ${String(planError)}`,
    }));

    if ("skip" in next) {
      await supabase
        .from("whatsapp_outbox")
        .update({ status: "skipped", last_error: next.skip })
        .eq("id", item.id);
      result.skipped++;
      continue;
    }

    try {
      const waId = await sendTemplate(next.to, next.template, next.params);
      await supabase.from("whatsapp_messages").insert({
        direction: "out",
        phone_wa: next.to,
        outbox_id: item.id,
        wa_message_id: waId,
        template: next.template,
        body: next.label,
      });
      await supabase
        .from("whatsapp_outbox")
        .update({ status: "sent", last_error: null })
        .eq("id", item.id);
      result.sent++;
    } catch (sendError) {
      const message = sendError instanceof Error ? sendError.message : String(sendError);
      const failed = item.attempts >= MAX_ATTEMPTS;
      await supabase
        .from("whatsapp_outbox")
        .update({
          status: failed ? "failed" : "pending",
          last_error: message.slice(0, 500),
          send_at: new Date(Date.now() + item.attempts * 5 * 60 * 1000).toISOString(),
        })
        .eq("id", item.id);
      result[failed ? "failed" : "retry"]++;
    }
  }

  return result;
}
