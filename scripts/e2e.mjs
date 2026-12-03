// Builds the app against the fake Supabase and runs Playwright. Extra args go to Playwright:
//   npm run e2e -- --project=desktop
// The CLIs run through node directly (no shell), so arguments are never re-parsed.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { e2eEnv } from "../e2e/env.ts";

const require = createRequire(import.meta.url);
const env = { ...process.env, ...e2eEnv };
const run = (cli, args) => {
  const result = spawnSync(process.execPath, [require.resolve(cli), ...args], {
    stdio: "inherit",
    env,
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
};

if (!process.argv.includes("--no-build")) run("next/dist/bin/next", ["build", "--webpack"]);
run("@playwright/test/cli", [
  "test",
  ...process.argv.slice(2).filter((arg) => arg !== "--no-build"),
]);
