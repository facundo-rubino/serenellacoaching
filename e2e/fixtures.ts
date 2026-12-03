import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";
import { FAKE_SUPABASE_PORT } from "./env";

export const fakeSupabase = `http://127.0.0.1:${FAKE_SUPABASE_PORT}`;

/**
 * Every test fails if the page reports a CSP violation or an uncaught error.
 * Analytics hits are blocked so tests never send data to the real Google Analytics.
 */
export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      await page.route(/google-analytics\.com\/(g\/)?collect/, (route) => route.abort());
      page.on("console", (message) => {
        if (/Content Security Policy|Refused to (load|execute|frame)/i.test(message.text())) {
          problems.push(`CSP: ${message.text()}`);
        }
      });
      page.on("pageerror", (error) => problems.push(`Page error: ${error.message}`));
      await page.addInitScript(() => {
        document.addEventListener("securitypolicyviolation", (event) => {
          console.error(
            `Content Security Policy violation: ${event.violatedDirective} ${event.blockedURI}`,
          );
        });
      });

      await use(problems);
      expect(problems, problems.join("\n")).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** WCAG 2.2 AA via axe; fails on serious or critical issues. */
export async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    // Third-party iframes (map, reviews) are outside our control.
    .exclude("iframe")
    .analyze();
  const blocking = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(
    blocking.map(
      (violation) =>
        `${violation.id}: ${violation.help} → ${violation.nodes
          .slice(0, 3)
          .map((node) => node.target.join(" "))
          .join(" | ")}`,
    ),
  ).toEqual([]);
}

export async function resetFakeSupabase() {
  await fetch(`${fakeSupabase}/__reset`);
}

export async function submissions(): Promise<Array<Record<string, unknown>>> {
  return (await fetch(`${fakeSupabase}/__submissions`)).json();
}
