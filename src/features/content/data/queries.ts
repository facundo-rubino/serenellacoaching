import "server-only";

import { z } from "zod";
import { cachedQuery, cacheTags } from "@/shared/lib/cache";
import { createPublicSupabaseClient } from "@/shared/supabase/public";
import {
  fallbackContact,
  fallbackContentList,
  fallbackFaq,
  fallbackNavigation,
  fallbackPages,
  fallbackSite,
} from "../model/fallback";
import { toAbout, toContactInfo, toContentCard, toLinks, toPage, toSiteInfo } from "../model/map";
import { contactRow, contentItemRow, faqRow, linkRow, pageRow, siteRow } from "../model/rows";
import type { ContentType, PageKey } from "../model/types";

// Every query throws on error so the failure is never cached; `cachedQuery` then
// serves the built-in copy instead.

function client() {
  const supabase = createPublicSupabaseClient();
  if (!supabase) throw new Error("Supabase is not configured");
  return supabase;
}

function rows<T extends z.ZodType>(schema: T, result: { data: unknown; error: unknown }) {
  if (result.error) throw result.error;
  return schema.parse(result.data) as z.infer<T>;
}

export const getSiteInfo = cachedQuery(
  "site",
  [cacheTags.site],
  async () =>
    toSiteInfo(
      rows(
        siteRow,
        await client()
          .from("site_settings")
          .select("name,title,description,analytics_id,metadata_base,logo_url,favicon_url")
          .single(),
      ),
    ),
  () => fallbackSite,
);

export const getNavigation = cachedQuery(
  "navigation",
  [cacheTags.navigation],
  async () =>
    toLinks(
      rows(
        z.array(linkRow),
        await client()
          .from("navigation_items")
          .select("id,label,href")
          .eq("status", "published")
          .order("sort_order"),
      ),
    ),
  () => fallbackNavigation,
);

export const getContactInfo = cachedQuery(
  "contact",
  [cacheTags.contact],
  async () => {
    const supabase = client();
    const [contact, socials] = await Promise.all([
      supabase.from("contact_settings").select("email,phone,address,map_embed_url").single(),
      supabase
        .from("social_links")
        .select("id,label,href")
        .eq("status", "published")
        .order("sort_order"),
    ]);
    return toContactInfo(rows(contactRow, contact), rows(z.array(linkRow), socials));
  },
  () => fallbackContact,
);

/** Published therapies or courses, each with its blocks (only of published items). */
export const getContentList = cachedQuery(
  "content-list",
  [cacheTags.content],
  async (type: ContentType) =>
    rows(
      z.array(contentItemRow),
      await client()
        .from("content_items")
        .select(
          "id,type,slug,title,summary,meta,image_url,image_alt," +
            "content_blocks(id,block_type,content,image_url,image_alt)",
        )
        .eq("status", "published")
        .eq("type", type)
        .order("sort_order")
        .order("sort_order", { referencedTable: "content_blocks" }),
    ).map(toContentCard),
  (type) => fallbackContentList(type as ContentType),
);

export async function getContentItem(type: ContentType, slug: string) {
  const items = await getContentList(type);
  return items.find((item) => item.slug === slug) ?? null;
}

export const getFaqItems = cachedQuery(
  "faq",
  [cacheTags.faq],
  async () =>
    rows(
      z.array(faqRow),
      await client()
        .from("faq_items")
        .select("id,question,answer")
        .eq("status", "published")
        .order("sort_order"),
    ),
  () => fallbackFaq,
);

/** Page copy (headings, hero, SEO texts) merged over the built-in copy. */
export const getPage = cachedQuery(
  "page",
  [cacheTags.pages],
  async (key: PageKey) =>
    toPage(
      key,
      rows(
        pageRow.nullable(),
        await client()
          .from("pages")
          .select(
            "title,seo_title,seo_description," +
              "page_sections(section_key,eyebrow,title,accent,body,image_url,image_alt,cta_label,cta_href)",
          )
          .eq("slug", key)
          .eq("status", "published")
          .eq("page_sections.status", "published")
          .order("sort_order", { referencedTable: "page_sections" })
          .maybeSingle(),
      ),
    ),
  (key) => fallbackPages[key as PageKey],
);

export async function getAbout() {
  return toAbout(await getPage("about"));
}
