import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { InquiryRow } from "../model/types";

/** The latest 100 inquiries, pending first. */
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
