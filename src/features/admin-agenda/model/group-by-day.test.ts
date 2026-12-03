import { describe, expect, it } from "vitest";
import { dayLabel, groupByDay } from "./group-by-day";
import type { AgendaSession } from "./types";

// 2026-12-03 22:30 in Uruguay is already the 4th in UTC.
const now = new Date("2026-12-04T01:30:00Z");

function session(id: string, session_date: string): AgendaSession {
  return {
    id,
    client_id: "c",
    therapy_label: null,
    session_date,
    modality: "presencial",
    paid: true,
    clients: null,
  };
}

describe("dayLabel", () => {
  it("names today and yesterday in Uruguay's time", () => {
    expect(dayLabel("2026-12-03", now)).toBe("Hoy");
    expect(dayLabel("2026-12-02", now)).toBe("Ayer");
    expect(dayLabel("2026-11-28", now)).toBe("28 de noviembre");
    expect(dayLabel("2025-12-31", now)).toBe("31 de diciembre de 2025");
  });
});

describe("groupByDay", () => {
  it("keeps the order and puts same-day sessions together", () => {
    const days = groupByDay(
      [session("a", "2026-12-03"), session("b", "2026-12-03"), session("c", "2026-11-28")],
      now,
    );
    expect(days.map((day) => [day.label, day.sessions.map((s) => s.id)])).toEqual([
      ["Hoy", ["a", "b"]],
      ["28 de noviembre", ["c"]],
    ]);
  });

  it("returns nothing for no sessions", () => {
    expect(groupByDay([], now)).toEqual([]);
  });
});
