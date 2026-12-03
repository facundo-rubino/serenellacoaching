import assert from "node:assert/strict";
import { test } from "vitest";
import { whatsappUrl } from "./phone";

test("normaliza teléfonos uruguayos y agrega el texto", () => {
  assert.equal(whatsappUrl("099 210 299"), "https://wa.me/59899210299");
  assert.equal(whatsappUrl("99210299"), "https://wa.me/59899210299");
  assert.equal(whatsappUrl("+598 99 210299"), "https://wa.me/59899210299");
  assert.equal(whatsappUrl("0054 9 11 1234 5678"), "https://wa.me/5491112345678");
  assert.equal(whatsappUrl("+54 9 11 1234 5678"), "https://wa.me/5491112345678");
  assert.equal(
    whatsappUrl("099210299", "Hola Ana & co"),
    "https://wa.me/59899210299?text=Hola%20Ana%20%26%20co",
  );
  assert.equal(whatsappUrl(null), null);
  assert.equal(whatsappUrl("  "), null);
});
