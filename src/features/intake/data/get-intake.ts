import "server-only";

import { tokenSchema } from "@/shared/lib/form-schema";
import { createPublicSupabaseClient } from "@/shared/supabase/public";
import type { IntakeInfo } from "../model/schema";

/** Returns the pending intake for a link token, or null when the token is invalid or unknown. */
export async function getIntake(token: string): Promise<IntakeInfo | null> {
  if (!tokenSchema.safeParse(token).success) return null;

  const supabase = createPublicSupabaseClient();
  if (!supabase) return null;

  const { data } = await supabase.rpc("get_intake", { p_token: token });
  return (data as IntakeInfo[] | null)?.[0] ?? null;
}
