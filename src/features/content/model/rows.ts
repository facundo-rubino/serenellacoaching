import { z } from "zod";

// Shape of the rows the public site reads. Parsed at the data boundary so a schema
// change in Supabase fails loudly (and falls back) instead of rendering `undefined`.

const text = z.string();
const optional = z.string().nullable();

export const siteRow = z.object({
  name: text,
  title: text,
  description: text,
  analytics_id: optional,
  metadata_base: optional,
  logo_url: optional,
  favicon_url: optional,
});

export const linkRow = z.object({ id: z.string(), label: text, href: text });

export const contactRow = z.object({
  email: text,
  phone: text,
  address: text,
  map_embed_url: text,
});

export const blockRow = z.object({
  id: z.string(),
  block_type: z.enum(["paragraph", "heading", "image"]),
  content: text,
  image_url: optional,
  image_alt: optional,
});

export const contentItemRow = z.object({
  id: z.string(),
  type: z.enum(["therapy", "course"]),
  slug: text,
  title: text,
  summary: text,
  meta: optional,
  image_url: text,
  image_alt: text,
  content_blocks: z.array(blockRow).default([]),
});

export const faqRow = z.object({ id: z.string(), question: text, answer: text });

export const sectionRow = z.object({
  section_key: text,
  eyebrow: optional,
  title: optional,
  accent: optional,
  body: optional,
  image_url: optional,
  image_alt: optional,
  cta_label: optional,
  cta_href: optional,
});

export const pageRow = z.object({
  title: text,
  seo_title: optional,
  seo_description: optional,
  page_sections: z.array(sectionRow).default([]),
});

export type SiteRow = z.infer<typeof siteRow>;
export type LinkRow = z.infer<typeof linkRow>;
export type ContactRow = z.infer<typeof contactRow>;
export type ContentItemRow = z.infer<typeof contentItemRow>;
export type FaqRow = z.infer<typeof faqRow>;
export type PageRow = z.infer<typeof pageRow>;
