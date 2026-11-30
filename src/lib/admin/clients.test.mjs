import assert from "node:assert/strict";
import test from "node:test";
import { countryName, daysSinceActivity } from "./clients.ts";

test("días desde la última sesión o compra", () => {
  const now = Date.parse("2026-12-01T12:00:00Z");
  assert.equal(daysSinceActivity(undefined, now), null);
  assert.equal(daysSinceActivity({ days_since_last: null, last_purchase: null }, now), null);
  assert.equal(daysSinceActivity({ days_since_last: 100, last_purchase: "2026-11-21T12:00:00Z" }, now), 10);
  assert.equal(daysSinceActivity({ days_since_last: 5, last_purchase: "2026-01-01T00:00:00Z" }, now), 5);
});

test("nombre de país en castellano", () => {
  assert.equal(countryName("MX"), "México");
  assert.equal(countryName(null), "");
});
