// Environment for the e2e build and server: a fake Supabase, never the real one.
export const FAKE_SUPABASE_PORT = 54329;
export const APP_PORT = 3300;

export const e2eEnv = {
  NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${FAKE_SUPABASE_PORT}`,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "e2e-anon-key",
  NEXT_PUBLIC_SITE_URL: "https://serenellacoaching.com",
  RATE_LIMIT_SECRET: "e2e-rate-limit-secret-0123456789abcdef",
  NEXT_TELEMETRY_DISABLED: "1",
};
