import { beforeEach, describe, expect, it, vi } from "vitest";

const config = vi.hoisted(() => ({ value: null as null | { url: string; anonKey: string } }));

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock("@/shared/supabase/config", () => ({ getSupabaseConfig: () => config.value }));

const { cachedQuery } = await import("./cache");

describe("cachedQuery", () => {
  beforeEach(() => {
    config.value = { url: "https://x.supabase.co", anonKey: "k" };
  });

  it("serves the fallback without querying when Supabase is not configured", async () => {
    config.value = null;
    const load = vi.fn(async () => "db");
    const query = cachedQuery("t", ["site"], load, () => "fallback");
    expect(await query()).toBe("fallback");
    expect(load).not.toHaveBeenCalled();
  });

  it("returns the loaded value and passes arguments through", async () => {
    const query = cachedQuery(
      "t",
      ["content"],
      async (type: string) => `db:${type}`,
      () => "fb",
    );
    expect(await query("course")).toBe("db:course");
  });

  it("falls back and logs only the technical error when the query fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const query = cachedQuery(
      "faq",
      ["faq"],
      async () => {
        throw new Error("relation does not exist");
      },
      () => "fallback",
    );
    expect(await query()).toBe("fallback");
    expect(log).toHaveBeenCalledWith("[content:faq] Error: relation does not exist");
  });
});
