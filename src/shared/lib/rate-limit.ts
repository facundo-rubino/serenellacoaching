import "server-only";

import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { createPublicSupabaseClient } from "@/shared/supabase/public";
import { logError } from "./log";

export type RateLimitedForm = "inquiry" | "intake" | "survey";

export const RATE_LIMIT_MESSAGE =
  "Recibimos varios envíos seguidos. Esperá unos minutos y probá de nuevo.";

/**
 * The address the hosting proxy saw: the LAST x-forwarded-for entry. Earlier entries
 * (and x-real-ip, unless the proxy overwrites it) can be written by the visitor, who
 * could then rotate them to skip the limit. Behind a CDN this would be the CDN's IP:
 * revisit if one is added (spec 008, open questions).
 */
export function clientIp(requestHeaders: Headers) {
  const hops = requestHeaders.get("x-forwarded-for")?.split(",") ?? [];
  return hops.at(-1)?.trim() || null;
}

/** HMAC so the stored value can't be reversed to the IP without the server secret. */
export function hashClient(ip: string, secret: string) {
  return createHmac("sha256", secret).update(ip).digest("hex");
}

/**
 * True when this visitor may submit `form` now (5 per 10 minutes, see migration
 * 202612030001). Fails open: without secret, IP or database the form keeps working.
 */
export async function allowFormSubmission(form: RateLimitedForm) {
  const secret = process.env.RATE_LIMIT_SECRET;
  const ip = clientIp(await headers());
  const supabase = createPublicSupabaseClient();
  if (!secret || !ip || !supabase) return true;

  const { data, error } = await supabase.rpc("consume_form_quota", {
    p_form: form,
    p_client_hash: hashClient(ip, secret),
  });
  if (error) {
    logError(`rate-limit:${form}`, error);
    return true;
  }
  return data !== false;
}
