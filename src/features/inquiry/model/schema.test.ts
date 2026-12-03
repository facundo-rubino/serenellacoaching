import { describe, expect, it } from "vitest";
import { inquirySchema } from "./schema";

const base = { kind: "", course_id: "", full_name: "Ana", phone: "", email: "", message: "" };

describe("inquirySchema", () => {
  it("needs a WhatsApp or an email to answer", () => {
    const result = inquirySchema.safeParse(base);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/WhatsApp o un email/);
  });

  it("defaults to a general inquiry without course", () => {
    expect(inquirySchema.parse({ ...base, phone: "099 123 456" })).toMatchObject({
      kind: "contacto",
      course_id: null,
      email: null,
    });
  });

  it("rejects an invalid email or course id", () => {
    expect(inquirySchema.safeParse({ ...base, email: "no-es-email" }).success).toBe(false);
    expect(inquirySchema.safeParse({ ...base, phone: "1", course_id: "x" }).success).toBe(false);
  });

  it("trims and caps the name", () => {
    expect(inquirySchema.safeParse({ ...base, phone: "1", full_name: "   " }).success).toBe(false);
    expect(
      inquirySchema.safeParse({ ...base, phone: "1", full_name: "a".repeat(121) }).success,
    ).toBe(false);
  });
});
