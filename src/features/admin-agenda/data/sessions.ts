import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { AgendaSession } from "../model/types";

export const AGENDA_LIMIT = 50;

/** The latest registered sessions, newest first. */
export async function listRecentSessions(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("client_sessions")
    .select("id,client_id,therapy_label,session_date,modality,paid,clients(full_name)")
    .order("session_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(AGENDA_LIMIT)
    .returns<AgendaSession[]>();
  if (error) throw error;
  return data ?? [];
}
