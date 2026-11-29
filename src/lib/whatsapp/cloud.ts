import { createHmac, timingSafeEqual } from "node:crypto";

// Kept free of "server-only" so node --test can import it; only server routes use it.

const GRAPH_URL = "https://graph.facebook.com/v23.0";

export const whatsappConfigured = () =>
  Boolean(process.env.WHATSAPP_TOKEN?.trim() && process.env.WHATSAPP_PHONE_NUMBER_ID?.trim());

/** Meta signs webhook bodies with the App Secret: X-Hub-Signature-256: sha256=<hex>. */
export function verifySignature(
  rawBody: string,
  header: string | null,
  appSecret: string | undefined,
) {
  if (!header?.startsWith("sha256=") || !appSecret) return false;
  const expected = Buffer.from(createHmac("sha256", appSecret).update(rawBody).digest("hex"));
  const received = Buffer.from(header.slice("sha256=".length));
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export async function sendTemplate(to: string, template: string, params: string[]) {
  const response = await fetch(`${GRAPH_URL}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name: template,
        language: { code: "es" },
        components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }],
      },
    }),
  });
  const json = (await response.json().catch(() => ({}))) as {
    messages?: { id: string }[];
    error?: { message?: string };
  };
  if (!response.ok || !json.messages?.[0]?.id) {
    throw new Error(json.error?.message ?? `WhatsApp HTTP ${response.status}`);
  }
  return json.messages[0].id;
}

export type InboundMessage = {
  id: string;
  from: string;
  name: string | null;
  text: string;
  timestamp: string;
};
export type StatusUpdate = { id: string; status: string; error: string | null };

type WebhookPayload = {
  entry?: {
    changes?: {
      value?: {
        contacts?: { wa_id: string; profile?: { name?: string } }[];
        messages?: {
          id: string;
          from: string;
          timestamp: string;
          type: string;
          text?: { body: string };
        }[];
        statuses?: {
          id: string;
          status: string;
          errors?: { title?: string; message?: string }[];
        }[];
      };
    }[];
  }[];
};

export function parseWebhook(payload: WebhookPayload) {
  const messages: InboundMessage[] = [];
  const statuses: StatusUpdate[] = [];

  for (const change of payload.entry?.flatMap((entry) => entry.changes ?? []) ?? []) {
    const value = change.value ?? {};
    const names = new Map(
      (value.contacts ?? []).map((contact) => [contact.wa_id, contact.profile?.name ?? null]),
    );
    for (const message of value.messages ?? []) {
      messages.push({
        id: message.id,
        from: message.from,
        name: names.get(message.from) ?? null,
        text: message.type === "text" ? (message.text?.body ?? "") : `[${message.type}]`,
        timestamp: message.timestamp,
      });
    }
    for (const status of value.statuses ?? []) {
      statuses.push({
        id: status.id,
        status: status.status,
        error: status.errors?.[0]
          ? (status.errors[0].message ?? status.errors[0].title ?? "Error")
          : null,
      });
    }
  }

  return { messages, statuses };
}

/** "BAJA" / "STOP" style replies turn automatic messages off for that person. */
export const isOptOut = (text: string) =>
  /^\s*(baja|stop|no (me )?escrib(an|as)( mas| más)?)\s*[.!]*\s*$/i.test(text);
