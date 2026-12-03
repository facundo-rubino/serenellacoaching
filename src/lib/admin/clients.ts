// Temporary (spec 009): client data and helpers live in features/admin-clients. What is left
// here belongs to screens that haven't moved yet (site).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { WhatsappSettingsRow } from "./types";

export {
  countryName,
  daysSinceActivity,
  getClient,
  listClientNames,
  listClientPlaces,
  listClientPurchases,
  listClients,
  listClientSessions,
  listClientSummaries,
  listTherapies,
  listWhatsappMessages,
  marketingEmails,
  waPhone,
  whatsappUrl,
  type ClientFilters,
} from "@/features/admin-clients";

export async function getWhatsappSettings(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("whatsapp_settings")
    .select("ficha_enabled,encuesta_enabled,acuse_enabled,alerta_enabled,alert_phone")
    .maybeSingle<WhatsappSettingsRow>();
  if (error) throw error;
  return data;
}
