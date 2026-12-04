import { describe, expect, it } from "vitest";
import { loginErrorMessage } from "./types";

describe("loginErrorMessage", () => {
  it("explains the known errors", () => {
    expect(loginErrorMessage("google_required")).toMatch(/Google/);
  });

  it("ignores unknown or missing codes (they come from the URL)", () => {
    expect(loginErrorMessage("<script>")).toBeNull();
    expect(loginErrorMessage("toString")).toBeNull();
    expect(loginErrorMessage(undefined)).toBeNull();
  });
});
