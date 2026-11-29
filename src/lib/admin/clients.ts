import type { SupabaseClient } from "@supabase/supabase-js";
import type { ClientRow, ClientSessionRow, ClientSummaryRow, InquiryRow, WhatsappMessageRow, WhatsappSettingsRow } from "./types";

export type ClientFilters = {
  q?: string;
  city?: string;
  archived?: boolean;
};

export async function listClients(supabase: SupabaseClient, filters: ClientFilters = {}) {
  let query = supabase.from("clients").select("*").order("full_name", { ascending: true });

  query = filters.archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);

  if (filters.city) {
    query = query.eq("city", filters.city);
  }

  const term = filters.q?.trim().replace(/[%,()*]/g, " ").trim();
  if (term) {
    query = query.or(`full_name.ilike.%${term}%,phone.ilike.%${term}%`);
  }

  const { data, error } = await query.returns<ClientRow[]>();
  if (error) throw error;
  return data ?? [];
}

export async function getClient(supabase: SupabaseClient, id: string) {
  const { data, error } = await supabase.from("clients").select("*").eq("id", id).maybeSingle<ClientRow>();
  if (error) throw error;
  return data;
}

export async function listClientPlaces(supabase: SupabaseClient) {
  const { data, error } = await supabase.from("clients").select("city,area");
  if (error) throw error;
  const unique = (values: (string | null)[]) =>
    [...new Set(values.filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b, "es"));
  return {
    cities: unique((data ?? []).map((row) => row.city)),
    areas: unique((data ?? []).map((row) => row.area)),
  };
}

export async function listClientNames(supabase: SupabaseClient) {
  const { data, error } = await supabase.from("clients").select("id,full_name").order("full_name");
  if (error) throw error;
  return (data ?? []) as { id: string; full_name: string }[];
}

// ponytail: numbers without country code are assumed Uruguayan (598); store "+54 …" for others.
// Mirrored in SQL by public.wa_phone() (migration 202611300001): keep both in sync.
export function waPhone(phone: string | null) {
  let digits = phone?.replace(/\D/g, "") ?? "";
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = `598${digits.slice(1)}`;
  else if (digits.length === 8) digits = `598${digits}`;
  return digits || null;
}

export function whatsappUrl(phone: string | null, text?: string) {
  const digits = waPhone(phone);
  return digits ? `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}` : null;
}

export async function listTherapies(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("content_items")
    .select("id,title")
    .eq("type", "therapy")
    .order("sort_order");
  if (error) throw error;
  return (data ?? []) as { id: string; title: string }[];
}

export async function listClientSessions(supabase: SupabaseClient, clientId: string) {
  const { data, error } = await supabase
    .from("client_sessions")
    .select("id,client_id,therapy_id,therapy_label,session_date,modality,amount,paid,notes,survey_token,survey_score,survey_comment,survey_answered_at")
    .eq("client_id", clientId)
    .order("session_date", { ascending: false })
    .returns<ClientSessionRow[]>();
  if (error) throw error;
  return data ?? [];
}

export async function listClientSummaries(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("client_summary")
    .select("client_id,first_visit,last_visit,sessions_count,days_since_last")
    .returns<ClientSummaryRow[]>();
  if (error) throw error;
  return new Map((data ?? []).map((row) => [row.client_id, row]));
}

export async function listInquiries(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("inquiries")
    .select("id,kind,course_label,full_name,phone,email,message,client_id,handled_at,created_at")
    .order("handled_at", { ascending: false, nullsFirst: true })
    .order("created_at", { ascending: false })
    .limit(100)
    .returns<InquiryRow[]>();
  if (error) throw error;
  return data ?? [];
}

export async function listWhatsappMessages(supabase: SupabaseClient, phoneWa: string | null) {
  if (!phoneWa) return [];
  const { data, error } = await supabase
    .from("whatsapp_messages")
    .select("id,direction,template,body,status,error,created_at")
    .eq("phone_wa", phoneWa)
    .order("created_at", { ascending: false })
    .limit(30)
    .returns<WhatsappMessageRow[]>();
  if (error) throw error;
  return data ?? [];
}

export async function getWhatsappSettings(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("whatsapp_settings")
    .select("ficha_enabled,encuesta_enabled,acuse_enabled,alerta_enabled,alert_phone")
    .maybeSingle<WhatsappSettingsRow>();
  if (error) throw error;
  return data;
}
