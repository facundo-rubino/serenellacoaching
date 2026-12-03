"use server";

import { fields, firstError, isBot, notifyOwner } from "@/shared/lib/form";
import type { FormState } from "@/shared/lib/form-state";
import { sendEmail } from "@/shared/lib/email";
import { allowFormSubmission, RATE_LIMIT_MESSAGE } from "@/shared/lib/rate-limit";
import { getSiteUrl } from "@/shared/lib/site-url";
import { createPublicSupabaseClient } from "@/shared/supabase/public";
import { type Inquiry, inquiryFields, inquirySchema } from "./model/schema";

function ownerNotice(data: Inquiry) {
  return [
    `${data.full_name} te escribió desde el sitio${data.kind === "curso" ? " por un curso" : ""}.`,
    data.phone ? `WhatsApp: ${data.phone}` : null,
    data.email ? `Email: ${data.email}` : null,
    data.message ? `\n${data.message}` : null,
    `\nVer consultas: ${getSiteUrl()}/admin/consultas`,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function submitInquiryAction(_: FormState, formData: FormData): Promise<FormState> {
  if (isBot(formData)) return { ok: true };
  if (!(await allowFormSubmission("inquiry"))) return { error: RATE_LIMIT_MESSAGE };

  const parsed = inquirySchema.safeParse(fields(formData, inquiryFields));
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = createPublicSupabaseClient();
  if (!supabase) return { error: "El formulario no está disponible. Escribinos por WhatsApp." };

  const data = parsed.data;
  const { error } = await supabase.rpc("submit_inquiry", {
    p_kind: data.kind,
    p_course_id: data.course_id,
    p_full_name: data.full_name,
    p_phone: data.phone,
    p_email: data.email,
    p_message: data.message,
  });
  if (error) {
    // Site-wide cap enforced by the database (migration 202612030001).
    if (error.message === "too many inquiries") return { error: RATE_LIMIT_MESSAGE };
    return { error: "No pudimos enviar tu mensaje. Probá de nuevo o escribinos por WhatsApp." };
  }

  await Promise.all([
    notifyOwner(`Nueva consulta de ${data.full_name}`, ownerNotice(data)),
    data.email
      ? sendEmail({
          to: data.email,
          subject: "Recibí tu mensaje",
          text: `Hola ${data.full_name.split(" ")[0]}!\n\nGracias por escribirme. Te respondo a la brevedad.\n\nSerenella`,
        })
      : null,
  ]);

  return { ok: true };
}
