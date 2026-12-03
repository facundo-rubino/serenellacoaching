import type { BrowserContext } from "@playwright/test";
import { APP_PORT, FAKE_SUPABASE_PORT } from "./env";

// Session cookie for the fake admin of e2e/fake-supabase.mjs. Only works against that fake:
// the server checks the token with GET /auth/v1/user, which the fake always accepts.

const base64url = (value: string) => Buffer.from(value).toString("base64url");

function fakeJwt(payload: Record<string, unknown>) {
  return [
    base64url(JSON.stringify({ alg: "HS256", typ: "JWT" })),
    base64url(JSON.stringify(payload)),
    "e2e",
  ].join(".");
}

export async function signInAsAdmin(context: BrowserContext) {
  const expiresAt = Math.floor(Date.now() / 1000) + 60 * 60;
  const user = {
    id: "44444444-4444-4444-8444-444444444444",
    aud: "authenticated",
    email: "admin@example.com",
    app_metadata: { provider: "google", providers: ["google"] },
    user_metadata: {},
  };
  const session = {
    access_token: fakeJwt({ sub: user.id, aal: "aal2", amr: [{ method: "totp" }], exp: expiresAt }),
    refresh_token: "e2e-refresh",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: expiresAt,
    user,
  };
  // @supabase/ssr names the cookie after the first label of the Supabase host.
  const name = `sb-${new URL(`http://127.0.0.1:${FAKE_SUPABASE_PORT}`).hostname.split(".")[0]}-auth-token`;
  await context.addCookies([
    {
      name,
      value: `base64-${base64url(JSON.stringify(session))}`,
      url: `http://127.0.0.1:${APP_PORT}`,
    },
  ]);
}
