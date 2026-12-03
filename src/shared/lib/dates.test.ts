import { describe, expect, it } from "vitest";
import { formatLongDate, formatShortDate, greeting, localDate, localDateDaysAgo } from "./dates";

// Uruguay is UTC-3 all year.
const at = (iso: string) => new Date(iso);

describe("dates in Uruguay", () => {
  it("keeps the local day when UTC already changed", () => {
    expect(localDate(at("2026-12-04T01:30:00Z"))).toBe("2026-12-03");
    expect(localDate(at("2026-12-04T03:30:00Z"))).toBe("2026-12-04");
  });

  it("counts days back across months", () => {
    expect(localDateDaysAgo(5, at("2026-12-03T15:00:00Z"))).toBe("2026-11-28");
  });

  it("greets by local hour", () => {
    expect(greeting(at("2026-12-03T11:00:00Z"))).toBe("Buen día"); // 08:00
    expect(greeting(at("2026-12-03T18:00:00Z"))).toBe("Buenas tardes"); // 15:00
    expect(greeting(at("2026-12-04T01:00:00Z"))).toBe("Buenas noches"); // 22:00
  });

  it("writes dates in Spanish", () => {
    expect(formatLongDate(at("2026-12-03T15:00:00Z"))).toBe("Jueves 3 de diciembre");
    expect(formatShortDate("2026-11-28")).toBe("28 de noviembre");
  });
});
