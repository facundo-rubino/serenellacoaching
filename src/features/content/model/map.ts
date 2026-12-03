import { routes } from "@/shared/lib/routes";
import {
  safeExternalHref,
  safeImageSrc,
  safeLinkHref,
  safeMapEmbedUrl,
} from "@/shared/lib/safe-url";
import { fallbackAbout, fallbackPages, fallbackSite, PLACEHOLDER_IMAGE } from "./fallback";
import type { ContactRow, ContentItemRow, LinkRow, PageRow, SiteRow } from "./rows";
import type {
  AboutContent,
  ContactInfo,
  ContentCard,
  PageContent,
  PageKey,
  PageSection,
  SiteInfo,
} from "./types";

// Pure row → view-model mapping. No I/O: everything here is unit tested.

const orUndefined = <T>(value: T | null) => value ?? undefined;

export function toSiteInfo(row: SiteRow): SiteInfo {
  return {
    name: row.name,
    title: row.title,
    description: row.description,
    analyticsId: orUndefined(row.analytics_id),
    metadataBase: safeExternalHref(row.metadata_base) ?? fallbackSite.metadataBase,
    logoUrl: safeImageSrc(row.logo_url) ?? fallbackSite.logoUrl,
    faviconUrl: safeImageSrc(row.favicon_url) ?? fallbackSite.faviconUrl,
  };
}

/** Links with an unsafe or malformed href are dropped, never rendered. */
export function toLinks(rows: LinkRow[], check: (href: string) => string | null = safeLinkHref) {
  return rows.flatMap(({ id, label, href }) => {
    const safe = check(href);
    return safe ? [{ id, label, href: safe }] : [];
  });
}

export function toContactInfo(row: ContactRow, socials: LinkRow[]): ContactInfo {
  return {
    email: row.email,
    phone: row.phone,
    address: row.address,
    mapEmbedUrl: safeMapEmbedUrl(row.map_embed_url) ?? "",
    socialLinks: toLinks(socials, safeExternalHref),
  };
}

export function toContentCard(row: ContentItemRow): ContentCard {
  const blocks = row.content_blocks.flatMap((block) => {
    const image = safeImageSrc(block.image_url) ?? undefined;
    if (block.block_type === "image" && !image) return [];
    return [
      {
        id: block.id,
        type: block.block_type,
        content: block.content,
        image,
        imageAlt: orUndefined(block.image_alt),
      },
    ];
  });
  const description = blocks
    .filter((block) => block.type !== "image" && block.content.trim().length > 0)
    .map((block) => block.content);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    description: description.length > 0 ? description : [row.summary],
    blocks,
    image: safeImageSrc(row.image_url) ?? PLACEHOLDER_IMAGE,
    imageAlt: row.image_alt,
    href: row.type === "therapy" ? routes.therapy(row.slug) : routes.course(row.slug),
    meta: orUndefined(row.meta),
  };
}

/** Page copy from the database on top of the built-in copy, section by section. */
export function toPage(key: PageKey, row: PageRow | null): PageContent {
  const fallback = fallbackPages[key];
  if (!row) return fallback;

  const sections: Record<string, PageSection> = { ...fallback.sections };
  for (const section of row.page_sections) {
    sections[section.section_key] = {
      eyebrow: orUndefined(section.eyebrow),
      title: orUndefined(section.title),
      accent: orUndefined(section.accent),
      body: orUndefined(section.body),
      image: safeImageSrc(section.image_url) ?? undefined,
      imageAlt: orUndefined(section.image_alt),
      ctaLabel: orUndefined(section.cta_label),
      ctaHref: safeLinkHref(section.cta_href) ?? undefined,
    };
  }

  return {
    title: row.title,
    seoTitle: row.seo_title ?? fallback.seoTitle,
    seoDescription: row.seo_description ?? fallback.seoDescription,
    sections,
  };
}

/** "Sobre mí" content comes from the `main` section of the about page. */
export function toAbout(page: PageContent): AboutContent {
  const section = page.sections.main;
  if (!section) return fallbackAbout;

  const body = section.body ?? fallbackAbout.paragraphs.join("\n");
  return {
    title: [section.title, section.accent].filter(Boolean).join(" ") || fallbackAbout.title,
    image: section.image ?? fallbackAbout.image,
    imageAlt: section.imageAlt ?? fallbackAbout.imageAlt,
    paragraphs: body
      .split("\n")
      .map((paragraph) => paragraph.trim())
      .filter(Boolean),
  };
}
