import { describe, expect, it } from "vitest";
import { intakeReferralSources, intakeSchema } from "./schema";

const token = "3f0c7a52-4d1e-4b8a-9a63-0f1e2d3c4b5a";
const base = {
  token,
  full_name: "Ana Pérez",
  phone: "",
  email: "",
  city: "",
  area: "",
  birth_date: "",
  referral_source: "",
  notes: "",
};

describe("intakeSchema", () => {
  it("accepts every option shown in the form", () => {
    for (const { value } of intakeReferralSources) {
      expect(intakeSchema.safeParse({ ...base, referral_source: value }).success).toBe(true);
    }
  });

  it("does not offer or accept admin-only sources", () => {
    const values = intakeReferralSources.map((source) => source.value as string);
    expect(values).not.toContain("hotmart");
    expect(intakeSchema.safeParse({ ...base, referral_source: "hotmart" }).success).toBe(false);
  });

  it("stores empty optional fields as null", () => {
    const parsed = intakeSchema.parse(base);
    expect(parsed).toMatchObject({
      email: null,
      city: null,
      birth_date: null,
      referral_source: null,
    });
  });

  it("rejects a malformed token or date", () => {
    expect(intakeSchema.safeParse({ ...base, token: "abc" }).success).toBe(false);
    expect(intakeSchema.safeParse({ ...base, birth_date: "01/02/1990" }).success).toBe(false);
  });
});
