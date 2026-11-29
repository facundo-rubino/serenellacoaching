import { createServiceSupabaseClient } from "@/lib/supabase/admin";
import { isOptOut, parseWebhook, verifySignature } from "@/lib/whatsapp/cloud";

export const dynamic = "force-dynamic";

// Meta's one-time subscription check.
export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const token = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  if (token && params.get("hub.mode") === "subscribe" && params.get("hub.verify_token") === token) {
    return new Response(params.get("hub.challenge") ?? "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  if (
    !verifySignature(
      rawBody,
      request.headers.get("x-hub-signature-256"),
      process.env.WHATSAPP_APP_SECRET?.trim(),
    )
  ) {
    return new Response("Invalid signature", { status: 401 });
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) return new Response("Not configured", { status: 503 });

  const { messages, statuses } = parseWebhook(JSON.parse(rawBody));

  for (const message of messages) {
    // Duplicate deliveries from Meta are ignored by the unique wa_message_id.
    const { error } = await supabase
      .from("whatsapp_messages")
      .upsert(
        {
          direction: "in",
          phone_wa: message.from,
          wa_message_id: message.id,
          body: message.text,
          status: "received",
        },
        { onConflict: "wa_message_id", ignoreDuplicates: true },
      );
    if (error) return new Response("Database error", { status: 500 }); // Meta retries

    const { data: client } = await supabase
      .from("clients")
      .select("id")
      .eq("phone_wa", message.from)
      .limit(1)
      .maybeSingle();
    if (client) {
      if (isOptOut(message.text)) {
        await supabase
          .from("clients")
          .update({ whatsapp_opt_out: true })
          .eq("phone_wa", message.from);
      }
      continue;
    }

    // Unknown number: one pending inquiry per number; later messages live in the WhatsApp history.
    const { count } = await supabase
      .from("inquiries")
      .select("id", { count: "exact", head: true })
      .eq("phone_wa", message.from)
      .is("handled_at", null);
    if (!count) {
      await supabase.from("inquiries").insert({
        kind: "whatsapp",
        full_name: message.name?.slice(0, 120) || `+${message.from}`,
        phone: `+${message.from}`,
        message: message.text.slice(0, 4000),
      });
    }
  }

  for (const status of statuses) {
    if (!["sent", "delivered", "read", "failed"].includes(status.status)) continue;
    await supabase
      .from("whatsapp_messages")
      .update({ status: status.status, error: status.error })
      .eq("wa_message_id", status.id);
  }

  return new Response("OK", { status: 200 });
}
