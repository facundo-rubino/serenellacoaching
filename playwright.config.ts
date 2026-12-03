import { defineConfig, devices } from "@playwright/test";
import { APP_PORT, e2eEnv, FAKE_SUPABASE_PORT } from "./e2e/env";

// E2E against the production build, with a fake Supabase (e2e/fake-supabase.mjs) so the
// tests run offline and never touch real data. `npm run e2e` builds and runs everything.

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${APP_PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command: `node e2e/fake-supabase.mjs ${FAKE_SUPABASE_PORT}`,
      url: `http://127.0.0.1:${FAKE_SUPABASE_PORT}/__submissions`,
      reuseExistingServer: false,
    },
    {
      command: `npx next start -p ${APP_PORT}`,
      url: `http://127.0.0.1:${APP_PORT}/robots.txt`,
      env: e2eEnv,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
