import { z } from "zod";

// URLs stored in the database end up in href, src and iframe attributes. They are
// checked when the admin saves them and again when the public site reads them.

/** A path on this site: "/x", "/#x". Not "//host" (protocol-relative) nor "/\host". */
export function isInternalPath(value: string) {
  return /^\/(?![/\\])[^\s\\]*$/.test(value);
}

function parseHttps(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

/** Links in navigation and buttons: a path on this site or an https URL. */
export function safeLinkHref(value: string | null | undefined) {
  if (!value) return null;
  return isInternalPath(value) || parseHttps(value) ? value : null;
}

/** Links that always leave the site (social networks): https only. */
export function safeExternalHref(value: string | null | undefined) {
  if (!value) return null;
  return parseHttps(value) ? value : null;
}

/** Only Google Maps embeds can go in the map iframe. */
export function safeMapEmbedUrl(value: string | null | undefined) {
  const url = value ? parseHttps(value) : null;
  if (!url) return null;

  const isEmbedPath = url.hostname === "www.google.com" && url.pathname.startsWith("/maps/embed");
  const isLegacyEmbed =
    (url.hostname === "maps.google.com" || url.hostname === "www.google.com") &&
    url.pathname === "/maps" &&
    url.searchParams.get("output") === "embed";

  return isEmbedPath || isLegacyEmbed ? url.toString() : null;
}

/**
 * Images: local files or Supabase Storage. Must match `images.remotePatterns` in
 * next.config.mjs, otherwise next/image throws and the page fails to render.
 */
export function safeImageSrc(value: string | null | undefined) {
  if (!value) return null;
  if (isInternalPath(value)) return value;

  const url = parseHttps(value);
  return url && url.hostname.endsWith(".supabase.co") ? value : null;
}

// Admin form schemas (messages in Serenella's words).

const refined = (check: (value: string) => string | null, message: string) =>
  z
    .string()
    .trim()
    .min(1, message)
    .refine((value) => check(value) !== null, message);

export const linkHrefSchema = refined(
  safeLinkHref,
  "Usá una página del sitio (empieza con /) o un enlace que empiece con https://",
);

export const externalUrlSchema = refined(
  safeExternalHref,
  "El enlace tiene que empezar con https://",
);

export const mapEmbedUrlSchema = refined(
  safeMapEmbedUrl,
  "Pegá el enlace para insertar de Google Maps (Compartir → Insertar un mapa).",
);

export const imageSrcSchema = refined(
  safeImageSrc,
  "La foto tiene que estar subida al sitio (elegila desde Fotos).",
);

/** Same rules, for optional fields: empty becomes null. */
export const optional = (schema: z.ZodType<string>) =>
  z.union([z.literal("").transform(() => null), schema]).nullable();
