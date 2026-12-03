import { describe, expect, it } from "vitest";
import { buildTodo } from "./todo";

const client = (id: string) => ({ id, name: `Cliente ${id}` });

describe("buildTodo", () => {
  it("is empty when there is nothing to do", () => {
    expect(
      buildTodo({
        pendingInquiries: 0,
        sessionsWithoutNotes: [],
        lastVisits: [],
        recontactDays: 60,
      }),
    ).toEqual([]);
  });

  it("puts inquiries first, then missing notes (newest first), then clients to write to", () => {
    const todo = buildTodo({
      pendingInquiries: 2,
      sessionsWithoutNotes: [
        { id: "s1", client: client("a"), date: "2026-11-20", therapy: "Reiki" },
        { id: "s2", client: client("b"), date: "2026-12-01", therapy: null },
      ],
      lastVisits: [{ client: client("c"), days: 30, whatsapp: null }],
      recontactDays: 60,
    });
    expect(todo.map((item) => item.kind)).toEqual(["inquiries", "notes", "notes", "no-visit"]);
    expect(todo[1]).toMatchObject({ sessionId: "s2" });
  });

  it("only flags clients between three weeks and the recontact limit, closest first", () => {
    const todo = buildTodo({
      pendingInquiries: 0,
      sessionsWithoutNotes: [],
      lastVisits: [
        { client: client("never"), days: null, whatsapp: null },
        { client: client("recent"), days: 20, whatsapp: null },
        { client: client("late"), days: 45, whatsapp: null },
        { client: client("due"), days: 21, whatsapp: "https://wa.me/598" },
        { client: client("old"), days: 61, whatsapp: null },
      ],
      recontactDays: 60,
    });
    expect(todo.map((item) => (item.kind === "no-visit" ? item.client.id : null))).toEqual([
      "due",
      "late",
    ]);
  });

  it("shows at most five of each kind", () => {
    const todo = buildTodo({
      pendingInquiries: 0,
      sessionsWithoutNotes: Array.from({ length: 8 }, (_, i) => ({
        id: `s${i}`,
        client: client(`${i}`),
        date: `2026-11-${10 + i}`,
        therapy: null,
      })),
      lastVisits: [],
      recontactDays: 60,
    });
    expect(todo).toHaveLength(5);
  });
});
