"use server";

import { z } from "zod";
import { notifyEmail, sendEmail } from "@/lib/email";
import { getSiteUrl } from "@/lib/supabase/config";
import { createPublicSupabaseClient } from "@/lib/supabase/public";

export type FormState = { ok?: boolean; error?: string };

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, "El texto es demasiado largo.")
    .transform((value) => value || null);

const field = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};

const isBot = (formData: FormData) => field(formData, "website").length > 0;

function firstError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Revisá los datos.";
}

function notifyOwner(subject: string, body: string) {
  const to = notifyEmail();
  return to ? sendEmail({ to, subject, text: body }) : Promise.resolve(false);
}

const inquirySchema = z
  .object({
    kind: z.enum(["contacto", "curso"]),
    course_id: z.string().uuid().nullable(),
    full_name: z.string().trim().min(1, "Escribí tu nombre.").max(120),
    phone: text(40),
    email: z.union([z.literal(""), z.string().trim().email("El email no parece válido.")]).transform((value) => value || null),
    message: text(4000),
  })
  .refine((value) => value.phone || value.email, "Dejá un WhatsApp o un email para poder responderte.");

export async function submitInquiryAction(_: FormState, formData: FormData): Promise<FormState> {
  if (isBot(formData)) return { ok: true };

  const parsed = inquirySchema.safeParse({
    kind: field(formData, "kind") || "contacto",
    course_id: field(formData, "course_id") || null,
    full_name: field(formData, "full_name"),
    phone: field(formData, "phone"),
    email: field(formData, "email"),
    message: field(formData, "message"),
  });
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
  if (error) return { error: "No pudimos enviar tu mensaje. Probá de nuevo o escribinos por WhatsApp." };

  await Promise.all([
    notifyOwner(
      `Nueva consulta de ${data.full_name}`,
      [
        `${data.full_name} te escribió desde el sitio${data.kind === "curso" ? " por un curso" : ""}.`,
        data.phone ? `WhatsApp: ${data.phone}` : null,
        data.email ? `Email: ${data.email}` : null,
        data.message ? `\n${data.message}` : null,
        `\nVer consultas: ${getSiteUrl()}/admin/consultas`,
      ]
        .filter(Boolean)
        .join("\n"),
    ),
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

const tokenSchema = z.string().uuid();
const dateSchema = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).transform((value) => value || null);

export async function submitIntakeAction(_: FormState, formData: FormData): Promise<FormState> {
  if (isBot(formData)) return { ok: true };
  if (formData.get("consent") !== "on") return { error: "Necesitamos tu consentimiento para guardar tus datos." };

  const parsed = z
    .object({
      token: tokenSchema,
      full_name: z.string().trim().min(1, "Escribí tu nombre.").max(120),
      phone: text(40),
      email: z.union([z.literal(""), z.string().trim().email("El email no parece válido.")]).transform((value) => value || null),
      city: text(80),
      area: text(80),
      birth_date: dateSchema,
      referral_source: z
        .enum(["recomendacion", "instagram", "facebook", "google", "sitio_web", "otro", ""])
        .transform((value) => value || null),
      notes: text(4000),
    })
    .safeParse(Object.fromEntries(["token", "full_name", "phone", "email", "city", "area", "birth_date", "referral_source", "notes"].map((key) => [key, field(formData, key)])));
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = createPublicSupabaseClient();
  if (!supabase) return { error: "El formulario no está disponible ahora." };

  const data = parsed.data;
  const { data: saved, error } = await supabase.rpc("submit_intake", {
    p_token: data.token,
    p_full_name: data.full_name,
    p_phone: data.phone,
    p_email: data.email,
    p_city: data.city,
    p_area: data.area,
    p_birth_date: data.birth_date,
    p_referral_source: data.referral_source,
    p_notes: data.notes,
    p_consent: true,
  });
  if (error) return { error: "No pudimos guardar tus datos. Probá de nuevo." };
  if (!saved) return { error: "Esta ficha ya fue completada. ¡Gracias!" };

  await notifyOwner(`${data.full_name} completó su ficha`, `${data.full_name} completó su ficha de admisión.\n\n${getSiteUrl()}/admin/clientes`);
  return { ok: true };
}

export async function submitSurveyAction(_: FormState, formData: FormData): Promise<FormState> {
  if (isBot(formData)) return { ok: true };

  const parsed = z
    .object({
      token: tokenSchema,
      score: z.coerce.number().int().min(1, "Elegí un puntaje.").max(5),
      comment: text(2000),
    })
    .safeParse({ token: field(formData, "token"), score: field(formData, "score") || 0, comment: field(formData, "comment") });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = createPublicSupabaseClient();
  if (!supabase) return { error: "La encuesta no está disponible ahora." };

  const { data: saved, error } = await supabase.rpc("submit_survey", {
    p_token: parsed.data.token,
    p_score: parsed.data.score,
    p_comment: parsed.data.comment,
  });
  if (error) return { error: "No pudimos guardar tu respuesta. Probá de nuevo." };
  if (!saved) return { error: "Esta encuesta ya fue respondida. ¡Gracias!" };

  await notifyOwner(
    `Nueva opinión: ${"★".repeat(parsed.data.score)}`,
    `Puntaje: ${parsed.data.score}/5${parsed.data.comment ? `\n\n"${parsed.data.comment}"` : ""}\n\n${getSiteUrl()}/admin`,
  );
  return { ok: true };
}
