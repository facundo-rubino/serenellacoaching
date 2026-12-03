"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { requireSupabaseServerClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/supabase/config";
import { sendEmail } from "@/lib/email";
import { intakeMessage, surveyMessage } from "@/lib/admin/messages";

export type ActionState = {
  error?: string;
  message?: string;
};

export type MfaEnrollState = ActionState & {
  factorId?: string;
  qrCode?: string;
  secret?: string;
};

const statusSchema = z.enum(["draft", "published"]);
const contentTypeSchema = z.enum(["therapy", "course"]);
const blockTypeSchema = z.enum(["paragraph", "heading", "image"]);
const webUrlSchema = z.string().url().refine((value) => /^https?:\/\//.test(value), "La URL debe usar HTTP o HTTPS.");
const internalOrWebUrlSchema = z.string().min(1).refine(
  (value) => value.startsWith("/") || webUrlSchema.safeParse(value).success,
  "Ingresá una ruta interna o una URL HTTP/HTTPS.",
);
const analyticsIdSchema = z.string().regex(/^G-[A-Z0-9]+$/).nullable();

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function nullableFormString(formData: FormData, key: string) {
  const value = formString(formData, key);
  return value.length > 0 ? value : null;
}

function formInteger(formData: FormData, key: string) {
  const value = Number.parseInt(formString(formData, key), 10);
  return Number.isFinite(value) ? value : 0;
}

function optionalUuid(formData: FormData, key = "id") {
  const value = formString(formData, key);
  return value.length > 0 ? z.string().uuid().parse(value) : null;
}

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function revalidatePublicPaths() {
  revalidatePath("/");
  revalidatePath("/terapias");
  revalidatePath("/cursos");
  revalidatePath("/sobre-mi");
  revalidatePath("/contacto");
  revalidatePath("/terapias/[slug]", "page");
  revalidatePath("/cursos/[slug]", "page");
}

function safeMessage(error: unknown) {
  return error instanceof Error ? error.message : "No se pudo completar la acción.";
}

export async function loginAdminWithGoogleAction() {
  const supabase = await requireSupabaseServerClient();
  const requestHeaders = await headers();
  const origin = process.env.NODE_ENV === "production" ? getSiteUrl() : (requestHeaders.get("origin") ?? getSiteUrl());
  const redirectTo = new URL("/admin/auth/callback", origin).toString();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      queryParams: {
        prompt: "select_account",
      },
    },
  });

  if (error || !data.url) {
    redirect("/admin/login?error=oauth");
  }

  redirect(data.url);
}

export async function signOutAdminAction() {
  const supabase = await requireSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function startMfaEnrollmentAction(state: MfaEnrollState, formData: FormData): Promise<MfaEnrollState> {
  void state;
  void formData;

  const { supabase } = await requireAdmin({ requireMfa: false });
  const { data: factors } = await supabase.auth.mfa.listFactors();

  for (const factor of factors?.all ?? []) {
    if (factor.factor_type === "totp" && factor.status === "unverified") {
      await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "Serenella admin",
    issuer: "SerenellaCoaching",
  });

  if (error) {
    return { error: error.message };
  }

  const svg = data.totp.qr_code.replace(/^data:image\/svg\+xml(?:;utf-8)?,/, "");
  const qrCode = `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;

  return {
    factorId: data.id,
    qrCode,
    secret: data.totp.secret,
    message: "Escaneá el QR y verificá el código para activar MFA.",
  };
}

export async function verifyMfaEnrollmentAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin({ requireMfa: false });
  const factorId = z.string().uuid().safeParse(formString(formData, "factorId"));
  const code = z.string().regex(/^\d{6}$/).safeParse(formString(formData, "code"));

  if (!factorId.success || !code.success) {
    return { error: "Ingresá el código de 6 dígitos." };
  }

  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId: factorId.data,
    code: code.data,
  });

  if (error) {
    return { error: "No se pudo verificar el código MFA." };
  }

  redirect("/admin");
}

export async function verifyMfaChallengeAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin({ requireMfa: false });
  const code = z.string().regex(/^\d{6}$/).safeParse(formString(formData, "code"));

  if (!code.success) {
    return { error: "Ingresá el código de 6 dígitos." };
  }

  const { data: factors, error: factorError } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp[0];

  if (factorError || !factor) {
    redirect("/admin/mfa/enroll");
  }

  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId: factor.id,
    code: code.data,
  });

  if (error) {
    return { error: "No se pudo verificar el código MFA." };
  }

  redirect("/admin");
}

export async function updateSiteSettingsAction(formData: FormData) {
  const { supabase } = await requireAdmin({ requireOwner: true });
  const payload = z
    .object({
      id: z.literal(true),
      name: z.string().min(1),
      title: z.string().min(1),
      description: z.string().min(1),
      analytics_id: analyticsIdSchema,
      metadata_base: webUrlSchema,
      logo_url: internalOrWebUrlSchema,
      favicon_url: internalOrWebUrlSchema,
    })
    .parse({
      id: true,
      name: formString(formData, "name"),
      title: formString(formData, "title"),
      description: formString(formData, "description"),
      analytics_id: nullableFormString(formData, "analytics_id"),
      metadata_base: formString(formData, "metadata_base"),
      logo_url: formString(formData, "logo_url"),
      favicon_url: formString(formData, "favicon_url"),
    });

  const { error } = await supabase.from("site_settings").upsert(payload);
  if (error) throw error;
  revalidatePublicPaths();
}

export async function updateContactSettingsAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const payload = z
    .object({
      id: z.literal(true),
      email: z.string().email(),
      phone: z.string().min(1),
      address: z.string().min(1),
      map_embed_url: webUrlSchema,
      form_url: webUrlSchema,
    })
    .parse({
      id: true,
      email: formString(formData, "email"),
      phone: formString(formData, "phone"),
      address: formString(formData, "address"),
      map_embed_url: formString(formData, "map_embed_url"),
      form_url: formString(formData, "form_url"),
    });

  const { error } = await supabase.from("contact_settings").upsert(payload);
  if (error) throw error;
  revalidatePublicPaths();
}

export async function upsertNavigationItemAction(formData: FormData) {
  const { supabase } = await requireAdmin({ requireOwner: true });
  const id = optionalUuid(formData);
  const payload = {
    label: z.string().min(1).parse(formString(formData, "label")),
    href: internalOrWebUrlSchema.parse(formString(formData, "href")),
    status: statusSchema.parse(formString(formData, "status") || "draft"),
    sort_order: formInteger(formData, "sort_order"),
  };
  const query = id ? supabase.from("navigation_items").update(payload).eq("id", id) : supabase.from("navigation_items").insert(payload);
  const { error } = await query;
  if (error) throw error;
  revalidatePublicPaths();
}

export async function deleteNavigationItemAction(formData: FormData) {
  const { supabase } = await requireAdmin({ requireOwner: true });
  const id = z.string().uuid().parse(formString(formData, "id"));
  const { error } = await supabase.from("navigation_items").delete().eq("id", id);
  if (error) throw error;
  revalidatePublicPaths();
}

export async function upsertSocialLinkAction(formData: FormData) {
  const { supabase } = await requireAdmin({ requireOwner: true });
  const id = optionalUuid(formData);
  const payload = {
    label: z.string().min(1).parse(formString(formData, "label")),
    href: webUrlSchema.parse(formString(formData, "href")),
    status: statusSchema.parse(formString(formData, "status") || "draft"),
    sort_order: formInteger(formData, "sort_order"),
  };
  const query = id ? supabase.from("social_links").update(payload).eq("id", id) : supabase.from("social_links").insert(payload);
  const { error } = await query;
  if (error) throw error;
  revalidatePublicPaths();
}

export async function deleteSocialLinkAction(formData: FormData) {
  const { supabase } = await requireAdmin({ requireOwner: true });
  const id = z.string().uuid().parse(formString(formData, "id"));
  const { error } = await supabase.from("social_links").delete().eq("id", id);
  if (error) throw error;
  revalidatePublicPaths();
}

export async function upsertContentItemAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = optionalUuid(formData);
  const title = z.string().min(1).parse(formString(formData, "title"));
  const slug = formString(formData, "slug") || slugify(title);
  const payload = {
    type: contentTypeSchema.parse(formString(formData, "type")),
    slug: z.string().min(1).parse(slug),
    title,
    summary: z.string().min(1).parse(formString(formData, "summary")),
    meta: nullableFormString(formData, "meta"),
    image_url: z.string().min(1).parse(formString(formData, "image_url")),
    image_alt: z.string().min(1).parse(formString(formData, "image_alt")),
    status: statusSchema.parse(formString(formData, "status") || "draft"),
    sort_order: formInteger(formData, "sort_order"),
    seo_title: nullableFormString(formData, "seo_title"),
    seo_description: nullableFormString(formData, "seo_description"),
  };
  const query = id ? supabase.from("content_items").update(payload).eq("id", id) : supabase.from("content_items").insert(payload);
  const { error } = await query;
  if (error) throw error;
  revalidatePublicPaths();
}

export async function deleteContentItemAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = z.string().uuid().parse(formString(formData, "id"));
  const { error } = await supabase.from("content_items").delete().eq("id", id);
  if (error) throw error;
  revalidatePublicPaths();
}

export async function upsertContentBlockAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = optionalUuid(formData);
  const payload = {
    item_id: z.string().uuid().parse(formString(formData, "item_id")),
    block_type: blockTypeSchema.parse(formString(formData, "block_type")),
    content: formString(formData, "content"),
    image_url: nullableFormString(formData, "image_url"),
    image_alt: nullableFormString(formData, "image_alt"),
    sort_order: formInteger(formData, "sort_order"),
  };
  const query = id ? supabase.from("content_blocks").update(payload).eq("id", id) : supabase.from("content_blocks").insert(payload);
  const { error } = await query;
  if (error) throw error;
  revalidatePublicPaths();
}

export async function deleteContentBlockAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = z.string().uuid().parse(formString(formData, "id"));
  const { error } = await supabase.from("content_blocks").delete().eq("id", id);
  if (error) throw error;
  revalidatePublicPaths();
}

export async function upsertFaqAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = optionalUuid(formData);
  const payload = {
    question: z.string().min(1).parse(formString(formData, "question")),
    answer: z.string().min(1).parse(formString(formData, "answer")),
    status: statusSchema.parse(formString(formData, "status") || "draft"),
    sort_order: formInteger(formData, "sort_order"),
  };
  const query = id ? supabase.from("faq_items").update(payload).eq("id", id) : supabase.from("faq_items").insert(payload);
  const { error } = await query;
  if (error) throw error;
  revalidatePublicPaths();
}

export async function deleteFaqAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = z.string().uuid().parse(formString(formData, "id"));
  const { error } = await supabase.from("faq_items").delete().eq("id", id);
  if (error) throw error;
  revalidatePublicPaths();
}

export async function upsertPageSectionAction(formData: FormData) {
  const { supabase } = await requireAdmin({ requireOwner: true });
  const id = z.string().uuid().parse(formString(formData, "id"));
  const payload = {
    eyebrow: nullableFormString(formData, "eyebrow"),
    title: nullableFormString(formData, "title"),
    accent: nullableFormString(formData, "accent"),
    body: nullableFormString(formData, "body"),
    image_url: nullableFormString(formData, "image_url"),
    image_alt: nullableFormString(formData, "image_alt"),
    cta_label: nullableFormString(formData, "cta_label"),
    cta_href: nullableFormString(formData, "cta_href"),
    status: statusSchema.parse(formString(formData, "status") || "draft"),
    sort_order: formInteger(formData, "sort_order"),
  };
  const { error } = await supabase.from("page_sections").update(payload).eq("id", id);
  if (error) throw error;
  revalidatePublicPaths();
}

export async function uploadMediaAction(formData: FormData) {
  const { supabase, user } = await requireAdmin({ requireOwner: true });
  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Seleccioná una imagen.");
  }

  const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"]);

  if (!allowedImageTypes.has(file.type)) {
    throw new Error("El formato de imagen no está permitido.");
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error("La imagen no puede superar los 10 MB.");
  }

  const title = nullableFormString(formData, "title") ?? file.name;
  const alt = formString(formData, "alt");
  const baseName = file.name.replace(/\.[^.]+$/, "");
  const extension = file.name.includes(".") ? file.name.split(".").pop() : "bin";
  const path = `uploads/${new Date().toISOString().slice(0, 10)}/${randomUUID()}-${slugify(baseName)}.${extension}`;

  const { error: uploadError } = await supabase.storage.from("site-media").upload(path, file, {
    contentType: file.type,
  });

  if (uploadError) {
    throw uploadError;
  }

  const { data } = supabase.storage.from("site-media").getPublicUrl(path);
  const { error } = await supabase.from("media_assets").insert({
    bucket: "site-media",
    path,
    public_url: data.publicUrl,
    title,
    alt,
    status: statusSchema.parse(formString(formData, "status") || "published"),
    created_by: user.id,
  });

  if (error) throw error;
  revalidatePublicPaths();
}

export async function updateMediaAssetAction(formData: FormData) {
  const { supabase } = await requireAdmin({ requireOwner: true });
  const id = z.string().uuid().parse(formString(formData, "id"));
  const payload = {
    title: nullableFormString(formData, "title"),
    alt: formString(formData, "alt"),
    status: statusSchema.parse(formString(formData, "status") || "draft"),
  };
  const { error } = await supabase.from("media_assets").update(payload).eq("id", id);
  if (error) throw error;
  revalidatePublicPaths();
}

export async function deleteMediaAssetAction(formData: FormData) {
  const { supabase } = await requireAdmin({ requireOwner: true });
  const id = z.string().uuid().parse(formString(formData, "id"));
  const path = z.string().min(1).parse(formString(formData, "path"));

  const { error: storageError } = await supabase.storage.from("site-media").remove([path]);
  if (storageError) throw storageError;

  const { error } = await supabase.from("media_assets").delete().eq("id", id);
  if (error) throw error;
  revalidatePublicPaths();
}

export async function runAdminAction(action: () => Promise<void>): Promise<ActionState> {
  try {
    await action();
    return { message: "Cambios guardados." };
  } catch (error) {
    return { error: safeMessage(error) };
  }
}

const referralSourceSchema = z
  .enum(["recomendacion", "instagram", "facebook", "google", "sitio_web", "hotmart", "anuncio", "otro"])
  .nullable();
const optionalDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable();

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
    country: z.string().regex(/^[A-Z]{2}$/).nullable().parse(nullableFormString(formData, "country")),
    region: nullableFormString(formData, "region"),
    tags: parseTags(formString(formData, "tags")),
  };
}

function parseTags(value: string) {
  return [...new Set(value.split(/[,;]/).map((tag) => tag.trim().slice(0, 40)).filter(Boolean))].slice(0, 30);
}

// Aceptar guarda la fecha (la primera vez); destildar registra la baja, sin borrar el historial.
function marketingFields(formData: FormData, current?: { marketing_consent_at: string | null; marketing_opt_out_at: string | null }) {
  const now = new Date().toISOString();
  const accepted = formData.get("marketing_consent") === "on";
  const wasAccepted = Boolean(current?.marketing_consent_at && !current.marketing_opt_out_at);
  if (accepted) {
    return { marketing_consent_at: wasAccepted ? current!.marketing_consent_at : now, marketing_opt_out_at: null };
  }
  return { marketing_opt_out_at: wasAccepted ? now : (current?.marketing_opt_out_at ?? null) };
}

export async function createClientAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const consent = formData.get("consent") === "on";
  const { data, error } = await supabase
    .from("clients")
    .insert({ ...clientPayload(formData), ...marketingFields(formData), consent_at: consent ? new Date().toISOString() : null })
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
    .single<{ consent_at: string | null; marketing_consent_at: string | null; marketing_opt_out_at: string | null }>();
  if (readError) throw readError;

  const consentAt = consent ? (current.consent_at ?? new Date().toISOString()) : null;
  const { error } = await supabase
    .from("clients")
    .update({ ...clientPayload(formData), ...marketingFields(formData, current), consent_at: consentAt })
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
    session_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elegí la fecha.").parse(formString(formData, "session_date")),
    modality: z.enum(["presencial", "online"]).parse(formString(formData, "modality") || "presencial"),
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

  const { error } = await supabase
    .from("client_sessions")
    .insert({ client_id: clientId, therapy_id: therapyId, therapy_label: therapyLabel, ...sessionPayload(formData) });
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
    session_date: new Date().toISOString().slice(0, 10),
    modality: "online",
    paid: true,
  });
  if (error) throw error;
  const { error: linkError } = await supabase.from("client_purchases").update({ session_id: sessionId }).eq("id", id);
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

export async function convertInquiryToClientAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = z.string().uuid().parse(formString(formData, "id"));
  const { data: inquiry, error: readError } = await supabase
    .from("inquiries")
    .select("full_name,phone,email,message,course_label,client_id")
    .eq("id", id)
    .single<{ full_name: string; phone: string | null; email: string | null; message: string | null; course_label: string | null; client_id: string | null }>();
  if (readError) throw readError;
  if (inquiry.client_id) redirect(`/admin/clientes/${inquiry.client_id}`);

  const note = [inquiry.course_label ? `Consultó por ${inquiry.course_label}.` : null, inquiry.message].filter(Boolean).join("\n");
  const { data: client, error } = await supabase
    .from("clients")
    .insert({
      full_name: inquiry.full_name,
      phone: inquiry.phone,
      email: inquiry.email,
      referral_source: "sitio_web",
      notes: note || null,
    })
    .select("id")
    .single<{ id: string }>();
  if (error) throw error;

  const { error: linkError } = await supabase
    .from("inquiries")
    .update({ client_id: client.id, handled_at: new Date().toISOString() })
    .eq("id", id);
  if (linkError) throw linkError;
  revalidatePath("/admin", "layout");
  redirect(`/admin/clientes/${client.id}`);
}

export async function setInquiryHandledAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = z.string().uuid().parse(formString(formData, "id"));
  const handled = formString(formData, "handled") !== "false";
  const { error } = await supabase
    .from("inquiries")
    .update({ handled_at: handled ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/admin", "layout");
}

export async function emailClientLinkAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const kind = z.enum(["ficha", "encuesta"]).parse(formString(formData, "kind"));
  const id = z.string().uuid().parse(formString(formData, "id"));

  let person: { full_name: string; email: string | null } | null = null;
  let text = "";
  if (kind === "ficha") {
    const { data } = await supabase.from("clients").select("full_name,email,intake_token").eq("id", id)
      .maybeSingle<{ full_name: string; email: string | null; intake_token: string }>();
    person = data;
    if (data) text = intakeMessage(data.full_name, data.intake_token);
  } else {
    const { data } = await supabase.from("client_sessions").select("survey_token,clients(full_name,email)").eq("id", id)
      .maybeSingle<{ survey_token: string; clients: { full_name: string; email: string | null } }>();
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

export async function updateWhatsappSettingsAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const checked = (key: string) => formData.get(key) === "on";
  const alertPhone = nullableFormString(formData, "alert_phone");
  if (checked("alerta_enabled") && !alertPhone) throw new Error("Escribí tu WhatsApp para recibir los avisos.");

  const { error } = await supabase
    .from("whatsapp_settings")
    .update({
      ficha_enabled: checked("ficha_enabled"),
      encuesta_enabled: checked("encuesta_enabled"),
      acuse_enabled: checked("acuse_enabled"),
      alerta_enabled: checked("alerta_enabled"),
      alert_phone: alertPhone,
    })
    .eq("id", true);
  if (error) throw error;
  revalidatePath("/admin/sitio");
}
