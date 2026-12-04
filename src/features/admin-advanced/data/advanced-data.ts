import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { AdminAdvancedData, AdminPageRow, AdminPageSectionRow } from "../model/types";

/** The technical settings of the site (owner only). */
export async function getAdminAdvancedData(supabase: SupabaseClient): Promise<AdminAdvancedData> {
  const [siteResult, navigationResult, socialResult, pageResult, sectionResult, mediaResult] =
    await Promise.all([
      supabase.from("site_settings").select("*").single(),
      supabase.from("navigation_items").select("*").order("sort_order"),
      supabase.from("social_links").select("*").order("sort_order"),
      supabase.from("pages").select("*").order("slug"),
      supabase.from("page_sections").select("*").order("sort_order"),
      supabase.from("media_assets").select("*").order("created_at", { ascending: false }).limit(24),
    ]);

  if (
    siteResult.error ||
    navigationResult.error ||
    socialResult.error ||
    pageResult.error ||
    sectionResult.error ||
    mediaResult.error
  ) {
    throw new Error("No se pudo cargar la configuración avanzada.");
  }

  const sectionsByPage = Map.groupBy(
    (sectionResult.data ?? []) as AdminPageSectionRow[],
    (section) => section.page_id,
  );

  return {
    site: siteResult.data,
    navigation: navigationResult.data ?? [],
    socialLinks: socialResult.data ?? [],
    pages: ((pageResult.data ?? []) as Omit<AdminPageRow, "sections">[]).map((page) => ({
      ...page,
      sections: sectionsByPage.get(page.id) ?? [],
    })),
    mediaAssets: mediaResult.data ?? [],
  };
}
