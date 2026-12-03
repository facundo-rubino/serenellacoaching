import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { countryName } from "../model/client-info";
import type {
  ClientFilters,
  ClientPurchaseRow,
  ClientRow,
  ClientSessionRow,
  ClientSummaryRow,
  WhatsappMessageRow,
} from "../model/types";

export async function listClients(supabase: SupabaseClient, filters: ClientFilters = {}) {
  let query = supabase.from("clients").select("*").order("full_name", { ascending: true });

  query = filters.archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);

  if (filters.city) {
    query = query.eq("city", filters.city);
  }
  if (filters.country) {
    query = query.eq("country", filters.country);
  }
  if (filters.source) {
    query = query.eq("referral_source", filters.source);
  }
  if (filters.tag) {
    query = query.contains("tags", [filters.tag]);
  }

  const term = filters.q
    ?.trim()
    .replace(/[%,()*]/g, " ")
    .trim();
  if (term) {
    query = query.or(`full_name.ilike.%${term}%,phone.ilike.%${term}%,email.ilike.%${term}%`);
  }

  const { data, error } = await query.returns<ClientRow[]>();
  if (error) throw error;
  return data ?? [];
}

export async function getClient(supabase: SupabaseClient, id: string) {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .eq("id", id)
    .maybeSingle<ClientRow>();
  if (error) throw error;
  return data;
}

export async function listClientPlaces(supabase: SupabaseClient) {
  const { data, error } = await supabase.from("clients").select("city,area,country,tags");
  if (error) throw error;
  const rows = (data ?? []) as Pick<ClientRow, "city" | "area" | "country" | "tags">[];
  const unique = (values: (string | null)[]) =>
    [...new Set(values.filter((value): value is string => Boolean(value)))].sort((a, b) =>
      a.localeCompare(b, "es"),
    );
  return {
    cities: unique(rows.map((row) => row.city)),
    areas: unique(rows.map((row) => row.area)),
    countries: unique(rows.map((row) => row.country)).sort((a, b) =>
      countryName(a).localeCompare(countryName(b), "es"),
    ),
    tags: unique(rows.flatMap((row) => row.tags ?? [])),
  };
}

export async function listClientNames(supabase: SupabaseClient) {
  const { data, error } = await supabase.from("clients").select("id,full_name").order("full_name");
  if (error) throw error;
  return (data ?? []) as { id: string; full_name: string }[];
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

export async function listClientPurchases(supabase: SupabaseClient, clientId: string) {
  const { data, error } = await supabase
    .from("client_purchases")
    .select(
      "id,client_id,source,external_id,product_label,purchased_at,amount_usd,paid_currency,paid_amount,payment_method,installments,coupon,campaign,session_id,created_at",
    )
    .eq("client_id", clientId)
    .order("purchased_at", { ascending: false })
    .returns<ClientPurchaseRow[]>();
  if (error) throw error;
  return data ?? [];
}

export async function listClientSessions(supabase: SupabaseClient, clientId: string) {
  const { data, error } = await supabase
    .from("client_sessions")
    .select(
      "id,client_id,therapy_id,therapy_label,session_date,modality,amount,paid,notes,survey_token,survey_score,survey_comment,survey_answered_at",
    )
    .eq("client_id", clientId)
    .order("session_date", { ascending: false })
    .returns<ClientSessionRow[]>();
  if (error) throw error;
  return data ?? [];
}

export async function listClientSummaries(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("client_summary")
    .select(
      "client_id,first_visit,last_visit,sessions_count,days_since_last,purchases_count,total_usd,last_purchase,pending_sessions",
    )
    .returns<ClientSummaryRow[]>();
  if (error) throw error;
  return new Map((data ?? []).map((row) => [row.client_id, row]));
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
