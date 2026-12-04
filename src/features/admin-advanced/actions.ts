"use server";

import { randomUUID } from "crypto";
import { z } from "zod";
import { requireAdmin } from "@/features/admin-auth";
import { formInteger, formString, nullableFormString, optionalUuid } from "@/features/admin-shell";
import { allCacheTags, cacheTags, expirePublicContent } from "@/shared/lib/cache";
import { externalUrlSchema, imageSrcSchema, linkHrefSchema, optional } from "@/shared/lib/safe-url";
import { slugify } from "@/shared/lib/slugify";

// Server actions of "Avanzado", all owner only (spec 009).

const statusSchema = z.enum(["draft", "published"]);
const idSchema = z.string().uuid();
const analyticsIdSchema = z
  .string()
  .regex(/^G-[A-Z0-9]+$/, "El código de Google Analytics empieza con G-.")
  .nullable();

const allowedImageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const requireOwner = () => requireAdmin({ requireOwner: true });

export async function updateSiteSettingsAction(formData: FormData) {
  const { supabase } = await requireOwner();
  const payload = z
    .object({
      id: z.literal(true),
      name: z.string().min(1),
      title: z.string().min(1),
      description: z.string().min(1),
      analytics_id: analyticsIdSchema,
      metadata_base: externalUrlSchema,
      logo_url: imageSrcSchema,
      favicon_url: imageSrcSchema,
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
  expirePublicContent(cacheTags.site);
}

function linkPayload(formData: FormData, href: z.ZodType<string>) {
  return {
    label: z.string().min(1).parse(formString(formData, "label")),
    href: href.parse(formString(formData, "href")),
    status: statusSchema.parse(formString(formData, "status") || "draft"),
    sort_order: formInteger(formData, "sort_order"),
  };
}

export async function upsertNavigationItemAction(formData: FormData) {
  const { supabase } = await requireOwner();
  const id = optionalUuid(formData);
  const payload = linkPayload(formData, linkHrefSchema);
  const { error } = id
    ? await supabase.from("navigation_items").update(payload).eq("id", id)
    : await supabase.from("navigation_items").insert(payload);
  if (error) throw error;
  expirePublicContent(cacheTags.navigation);
}

export async function deleteNavigationItemAction(formData: FormData) {
  const { supabase } = await requireOwner();
  const id = idSchema.parse(formString(formData, "id"));
  const { error } = await supabase.from("navigation_items").delete().eq("id", id);
  if (error) throw error;
  expirePublicContent(cacheTags.navigation);
}

export async function upsertSocialLinkAction(formData: FormData) {
  const { supabase } = await requireOwner();
  const id = optionalUuid(formData);
  const payload = linkPayload(formData, externalUrlSchema);
  const { error } = id
    ? await supabase.from("social_links").update(payload).eq("id", id)
    : await supabase.from("social_links").insert(payload);
  if (error) throw error;
  expirePublicContent(cacheTags.contact);
}

export async function deleteSocialLinkAction(formData: FormData) {
  const { supabase } = await requireOwner();
  const id = idSchema.parse(formString(formData, "id"));
  const { error } = await supabase.from("social_links").delete().eq("id", id);
  if (error) throw error;
  expirePublicContent(cacheTags.contact);
}

export async function upsertPageSectionAction(formData: FormData) {
  const { supabase } = await requireOwner();
  const id = idSchema.parse(formString(formData, "id"));
  const payload = {
    eyebrow: nullableFormString(formData, "eyebrow"),
    title: nullableFormString(formData, "title"),
    accent: nullableFormString(formData, "accent"),
    body: nullableFormString(formData, "body"),
    image_url: optional(imageSrcSchema).parse(nullableFormString(formData, "image_url")),
    image_alt: nullableFormString(formData, "image_alt"),
    cta_label: nullableFormString(formData, "cta_label"),
    cta_href: optional(linkHrefSchema).parse(nullableFormString(formData, "cta_href")),
    status: statusSchema.parse(formString(formData, "status") || "draft"),
    sort_order: formInteger(formData, "sort_order"),
  };
  const { error } = await supabase.from("page_sections").update(payload).eq("id", id);
  if (error) throw error;
  expirePublicContent(cacheTags.pages);
}

export async function uploadMediaAction(formData: FormData) {
  const { supabase, user } = await requireOwner();
  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Seleccioná una imagen.");
  }
  if (!allowedImageTypes.has(file.type)) {
    throw new Error("El formato de imagen no está permitido.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("La imagen no puede superar los 10 MB.");
  }

  const title = nullableFormString(formData, "title") ?? file.name;
  const alt = formString(formData, "alt");
  const baseName = file.name.replace(/\.[^.]+$/, "");
  const extension = file.name.includes(".") ? file.name.split(".").pop() : "bin";
  const path = `uploads/${new Date().toISOString().slice(0, 10)}/${randomUUID()}-${slugify(baseName)}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from("site-media")
    .upload(path, file, { contentType: file.type });
  if (uploadError) throw uploadError;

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
  expirePublicContent(...allCacheTags);
}

export async function updateMediaAssetAction(formData: FormData) {
  const { supabase } = await requireOwner();
  const id = idSchema.parse(formString(formData, "id"));
  const payload = {
    title: nullableFormString(formData, "title"),
    alt: formString(formData, "alt"),
    status: statusSchema.parse(formString(formData, "status") || "draft"),
  };
  const { error } = await supabase.from("media_assets").update(payload).eq("id", id);
  if (error) throw error;
  expirePublicContent(...allCacheTags);
}

export async function deleteMediaAssetAction(formData: FormData) {
  const { supabase } = await requireOwner();
  const id = idSchema.parse(formString(formData, "id"));
  // The file's path comes from the database, never from the form.
  const { data: asset, error: readError } = await supabase
    .from("media_assets")
    .select("path")
    .eq("id", id)
    .single<{ path: string }>();
  if (readError) throw readError;

  const { error: storageError } = await supabase.storage.from("site-media").remove([asset.path]);
  if (storageError) throw storageError;

  const { error } = await supabase.from("media_assets").delete().eq("id", id);
  if (error) throw error;
  expirePublicContent(...allCacheTags);
}
