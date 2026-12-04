"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/features/admin-auth";
import { formInteger, formString, nullableFormString, optionalUuid } from "@/features/admin-shell";
import { cacheTags, expirePublicContent } from "@/shared/lib/cache";
import {
  externalUrlSchema,
  imageSrcSchema,
  mapEmbedUrlSchema,
  optional,
} from "@/shared/lib/safe-url";
import { slugify } from "@/shared/lib/slugify";

// Server actions of "Mi sitio" (spec 009).

const statusSchema = z.enum(["draft", "published"]);
const contentTypeSchema = z.enum(["therapy", "course"]);
const blockTypeSchema = z.enum(["paragraph", "heading", "image"]);
const idSchema = z.string().uuid();

export async function updateContactSettingsAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const payload = z
    .object({
      id: z.literal(true),
      email: z.string().email("El email no parece válido."),
      phone: z.string().min(1, "Escribí el teléfono."),
      address: z.string().min(1, "Escribí la dirección."),
      map_embed_url: mapEmbedUrlSchema,
      form_url: externalUrlSchema,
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
  expirePublicContent(cacheTags.contact);
}

export async function upsertContentItemAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = optionalUuid(formData);
  const title = z.string().min(1, "Escribí el título.").parse(formString(formData, "title"));
  const slug = formString(formData, "slug") || slugify(title);
  const payload = {
    type: contentTypeSchema.parse(formString(formData, "type")),
    slug: z.string().min(1).parse(slug),
    title,
    summary: z.string().min(1, "Escribí la descripción.").parse(formString(formData, "summary")),
    meta: nullableFormString(formData, "meta"),
    image_url: imageSrcSchema.parse(formString(formData, "image_url")),
    image_alt: z
      .string()
      .min(1, "Contá qué se ve en la foto.")
      .parse(formString(formData, "image_alt")),
    status: statusSchema.parse(formString(formData, "status") || "draft"),
    sort_order: formInteger(formData, "sort_order"),
    seo_title: nullableFormString(formData, "seo_title"),
    seo_description: nullableFormString(formData, "seo_description"),
  };
  const query = id
    ? supabase.from("content_items").update(payload).eq("id", id)
    : supabase.from("content_items").insert(payload);
  const { error } = await query;
  if (error) throw error;
  expirePublicContent(cacheTags.content);
}

export async function deleteContentItemAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = idSchema.parse(formString(formData, "id"));
  const { error } = await supabase.from("content_items").delete().eq("id", id);
  if (error) throw error;
  expirePublicContent(cacheTags.content);
}

export async function upsertContentBlockAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = optionalUuid(formData);
  const payload = {
    item_id: idSchema.parse(formString(formData, "item_id")),
    block_type: blockTypeSchema.parse(formString(formData, "block_type")),
    content: formString(formData, "content"),
    image_url: optional(imageSrcSchema).parse(nullableFormString(formData, "image_url")),
    image_alt: nullableFormString(formData, "image_alt"),
    sort_order: formInteger(formData, "sort_order"),
  };
  const query = id
    ? supabase.from("content_blocks").update(payload).eq("id", id)
    : supabase.from("content_blocks").insert(payload);
  const { error } = await query;
  if (error) throw error;
  expirePublicContent(cacheTags.content);
}

export async function deleteContentBlockAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = idSchema.parse(formString(formData, "id"));
  const { error } = await supabase.from("content_blocks").delete().eq("id", id);
  if (error) throw error;
  expirePublicContent(cacheTags.content);
}

export async function upsertFaqAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = optionalUuid(formData);
  const payload = {
    question: z.string().min(1, "Escribí la pregunta.").parse(formString(formData, "question")),
    answer: z.string().min(1, "Escribí la respuesta.").parse(formString(formData, "answer")),
    status: statusSchema.parse(formString(formData, "status") || "draft"),
    sort_order: formInteger(formData, "sort_order"),
  };
  const query = id
    ? supabase.from("faq_items").update(payload).eq("id", id)
    : supabase.from("faq_items").insert(payload);
  const { error } = await query;
  if (error) throw error;
  expirePublicContent(cacheTags.faq);
}

export async function deleteFaqAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = idSchema.parse(formString(formData, "id"));
  const { error } = await supabase.from("faq_items").delete().eq("id", id);
  if (error) throw error;
  expirePublicContent(cacheTags.faq);
}

export async function updateWhatsappSettingsAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const checked = (key: string) => formData.get(key) === "on";
  const alertPhone = nullableFormString(formData, "alert_phone");
  if (checked("alerta_enabled") && !alertPhone)
    throw new Error("Escribí tu WhatsApp para recibir los avisos.");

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
