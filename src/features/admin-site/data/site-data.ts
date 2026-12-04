import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AdminContentBlockRow,
  AdminContentItemRow,
  AdminSiteData,
  WhatsappSettingsRow,
} from "../model/types";

/** Everything "Mi sitio" edits: offerings with their text, FAQ, contact and WhatsApp. */
export async function getAdminSiteData(supabase: SupabaseClient): Promise<AdminSiteData> {
  const [contactResult, contentResult, blockResult, faqResult, whatsappResult] = await Promise.all([
    supabase.from("contact_settings").select("*").single(),
    supabase.from("content_items").select("*").order("type").order("sort_order"),
    supabase.from("content_blocks").select("*").order("sort_order"),
    supabase.from("faq_items").select("*").order("sort_order"),
    supabase
      .from("whatsapp_settings")
      .select("ficha_enabled,encuesta_enabled,acuse_enabled,alerta_enabled,alert_phone")
      .maybeSingle<WhatsappSettingsRow>(),
  ]);

  if (
    contactResult.error ||
    contentResult.error ||
    blockResult.error ||
    faqResult.error ||
    whatsappResult.error
  ) {
    throw new Error("No se pudo cargar el contenido del sitio.");
  }

  const blocksByItem = Map.groupBy(
    (blockResult.data ?? []) as AdminContentBlockRow[],
    (block) => block.item_id,
  );

  return {
    contact: contactResult.data,
    contentItems: ((contentResult.data ?? []) as Omit<AdminContentItemRow, "blocks">[]).map(
      (item) => ({ ...item, blocks: blocksByItem.get(item.id) ?? [] }),
    ),
    faqItems: faqResult.data ?? [],
    whatsapp: whatsappResult.data,
  };
}
