import "server-only";

import { tokenSchema } from "@/shared/lib/form-schema";
import { createPublicSupabaseClient } from "@/shared/supabase/public";
import type { SurveyInfo } from "../model/schema";

/** Returns the survey for a link token, or null when the token is invalid or unknown. */
export async function getSurvey(token: string): Promise<SurveyInfo | null> {
  if (!tokenSchema.safeParse(token).success) return null;

  const supabase = createPublicSupabaseClient();
  if (!supabase) return null;

  const { data } = await supabase.rpc("get_survey", { p_token: token });
  return (data as SurveyInfo[] | null)?.[0] ?? null;
}
