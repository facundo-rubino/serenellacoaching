import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "vitest";
import { isOptOut, parseWebhook, verifySignature } from "./cloud.ts";

const secret = "app-secret";
const sign = (body: string) => `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;

test("acepta solo webhooks firmados con el App Secret", () => {
  const body = '{"entry":[]}';
  assert.equal(verifySignature(body, sign(body), secret), true);
  assert.equal(verifySignature(body + " ", sign(body), secret), false);
  assert.equal(verifySignature(body, sign(body), "otro-secreto"), false);
  assert.equal(verifySignature(body, null, secret), false);
  assert.equal(verifySignature(body, "sha256=abc", secret), false);
  assert.equal(verifySignature(body, sign(body), undefined), false);
});

test("extrae mensajes entrantes y estados", () => {
  const parsed = parseWebhook({
    entry: [
      {
        changes: [
          {
            value: {
              contacts: [{ wa_id: "59899210299", profile: { name: "Ana" } }],
              messages: [
                {
                  id: "wamid.1",
                  from: "59899210299",
                  timestamp: "1",
                  type: "text",
                  text: { body: "Hola!" },
                },
                { id: "wamid.2", from: "59899210299", timestamp: "2", type: "audio" },
              ],
              statuses: [{ id: "wamid.9", status: "failed", errors: [{ title: "Re-engagement" }] }],
            },
          },
        ],
      },
    ],
  });
  assert.deepEqual(parsed.messages, [
    { id: "wamid.1", from: "59899210299", name: "Ana", text: "Hola!", timestamp: "1" },
    { id: "wamid.2", from: "59899210299", name: "Ana", text: "[audio]", timestamp: "2" },
  ]);
  assert.deepEqual(parsed.statuses, [{ id: "wamid.9", status: "failed", error: "Re-engagement" }]);
  assert.deepEqual(parseWebhook({}), { messages: [], statuses: [] });
});

test("reconoce pedidos de baja sin falsos positivos", () => {
  for (const text of ["BAJA", "baja.", " Stop ", "no me escriban más"])
    assert.equal(isOptOut(text), true, text);
  for (const text of ["Hola, quiero dar de baja mi turno del martes", "no puedo ir", "stopear"])
    assert.equal(isOptOut(text), false, text);
});
