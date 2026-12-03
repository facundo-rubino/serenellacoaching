import { describe, expect, it } from "vitest";
import { inquiryContext, splitInquiries } from "./inquiry-info";
import type { InquiryRow } from "./types";

function inquiry(overrides: Partial<InquiryRow> = {}): InquiryRow {
  return {
    id: "i",
    kind: "contacto",
    course_label: null,
    full_name: "Marta",
    phone: null,
    email: null,
    message: null,
    client_id: null,
    handled_at: null,
    created_at: "2026-12-04T01:30:00Z",
    ...overrides,
  };
}

describe("inquiryContext", () => {
  it("uses Uruguay's date (22:30 of the 3rd, already the 4th in UTC)", () => {
    expect(inquiryContext(inquiry())).toBe("3 de diciembre");
  });

  it("adds the course and where it came from", () => {
    expect(inquiryContext(inquiry({ kind: "whatsapp", course_label: "Reiki 1" }))).toBe(
      "3 de diciembre · Curso: Reiki 1 · Te escribió por WhatsApp",
    );
  });
});

describe("splitInquiries", () => {
  it("separates pending from answered, keeping the order", () => {
    const { pending, handled } = splitInquiries([
      inquiry({ id: "a" }),
      inquiry({ id: "b", handled_at: "2026-12-01T10:00:00Z" }),
      inquiry({ id: "c" }),
    ]);
    expect(pending.map((item) => item.id)).toEqual(["a", "c"]);
    expect(handled.map((item) => item.id)).toEqual(["b"]);
  });
});
