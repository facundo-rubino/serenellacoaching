import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  headers: new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }),
  calls: [] as Array<{ p_form: string; p_client_hash: string }>,
  rpcError: null as null | { message: string },
}));

vi.mock("next/headers", () => ({ headers: async () => state.headers }));
vi.mock("@/shared/supabase/public", () => ({
  createPublicSupabaseClient: () => ({
    // Simulates consume_form_quota: 5 per visitor and form.
    rpc: async (_name: string, args: { p_form: string; p_client_hash: string }) => {
      if (state.rpcError) return { data: null, error: state.rpcError };
      state.calls.push(args);
      const used = state.calls.filter(
        (call) => call.p_form === args.p_form && call.p_client_hash === args.p_client_hash,
      ).length;
      return { data: used <= 5, error: null };
    },
  }),
}));

const { allowFormSubmission, clientIp, hashClient } = await import("./rate-limit");

describe("clientIp", () => {
  it("uses the hop added by the proxy, not the ones the visitor can forge", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "6.6.6.6, 203.0.113.7" }))).toBe(
      "203.0.113.7",
    );
    expect(clientIp(new Headers({ "x-real-ip": "6.6.6.6" }))).toBeNull();
    expect(clientIp(new Headers())).toBeNull();
  });
});

describe("hashClient", () => {
  it("never exposes the IP and depends on the secret", () => {
    const hash = hashClient("203.0.113.7", "s1");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain("203");
    expect(hashClient("203.0.113.7", "s2")).not.toBe(hash);
  });
});

describe("allowFormSubmission", () => {
  beforeEach(() => {
    state.calls = [];
    state.rpcError = null;
    vi.stubEnv("RATE_LIMIT_SECRET", "test-secret");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://x.supabase.co");
  });

  it("blocks the sixth submission of the same visitor within the window", async () => {
    const results = [];
    for (let i = 0; i < 6; i++) results.push(await allowFormSubmission("inquiry"));
    expect(results).toEqual([true, true, true, true, true, false]);
    expect(state.calls[0]?.p_client_hash).not.toContain("10.0.0.1");
  });

  it("counts each form separately", async () => {
    for (let i = 0; i < 5; i++) await allowFormSubmission("inquiry");
    expect(await allowFormSubmission("survey")).toBe(true);
  });

  it("fails open when the secret is missing or the database errors", async () => {
    vi.stubEnv("RATE_LIMIT_SECRET", "");
    expect(await allowFormSubmission("inquiry")).toBe(true);
    expect(state.calls).toHaveLength(0);

    vi.stubEnv("RATE_LIMIT_SECRET", "test-secret");
    state.rpcError = { message: "function consume_form_quota does not exist" };
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await allowFormSubmission("inquiry")).toBe(true);
  });
});
