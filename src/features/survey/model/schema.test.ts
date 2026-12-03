import { describe, expect, it } from "vitest";
import { formatSessionDate, surveySchema } from "./schema";

describe("surveySchema", () => {
  const token = "3f0c7a52-4d1e-4b8a-9a63-0f1e2d3c4b5a";

  it("requires a score from 1 to 5", () => {
    expect(surveySchema.safeParse({ token, score: 0, comment: "" }).success).toBe(false);
    expect(surveySchema.safeParse({ token, score: "6", comment: "" }).success).toBe(false);
    expect(surveySchema.parse({ token, score: "4", comment: "" })).toEqual({
      token,
      score: 4,
      comment: null,
    });
  });
});

describe("formatSessionDate", () => {
  it("keeps the calendar day regardless of timezone", () => {
    expect(formatSessionDate("2026-12-03")).toBe("3 de diciembre");
  });
});
