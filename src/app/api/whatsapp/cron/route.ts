import { timingSafeEqual } from "node:crypto";
import { createServiceSupabaseClient } from "@/shared/supabase/admin";
import { whatsappConfigured } from "@/lib/whatsapp/cloud";
import { processOutbox } from "@/lib/whatsapp/outbox";

export const dynamic = "force-dynamic";

function authorized(header: string | null) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

// Called every minute by pg_cron (migration 202611300001).
export async function POST(request: Request) {
  if (!authorized(request.headers.get("authorization")))
    return new Response("Unauthorized", { status: 401 });

  const supabase = createServiceSupabaseClient();
  if (!supabase || !whatsappConfigured())
    return Response.json({ ok: false, reason: "not_configured" }, { status: 503 });

  return Response.json({ ok: true, ...(await processOutbox(supabase)) });
}
