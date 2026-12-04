import { describe, expect, it } from "vitest";
import { slugify } from "./slugify";

describe("slugify", () => {
  it("drops accents and symbols", () => {
    expect(slugify("  Gestión Emocional: nivel 1! ")).toBe("gestion-emocional-nivel-1");
  });

  it("caps the length at 80", () => {
    expect(slugify("a".repeat(100))).toHaveLength(80);
  });
});
