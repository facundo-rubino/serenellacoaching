import { expect, expectAccessible, test } from "./fixtures";

const pages = [
  { path: "/", heading: /Encontrá tu/ },
  { path: "/terapias", heading: /Todas las/ },
  { path: "/terapias/terapia-de-prueba", heading: "Terapia de prueba" },
  { path: "/cursos", heading: /Formaciones/ },
  { path: "/cursos/curso-de-prueba", heading: "Curso de prueba" },
  { path: "/sobre-mi", heading: /Hola! Me llamo/ },
  { path: "/contacto", heading: /Coordinemos/ },
];

for (const { path, heading } of pages) {
  test(`${path} renders, is accessible and respects the CSP`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(page.getByRole("banner")).toBeVisible();
    await expectAccessible(page);
  });
}

test("content comes from the database, and unsafe links from it are not rendered", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Terapia de prueba" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Malicioso" })).toHaveCount(0);
  await expect(page.locator('a[href^="javascript:"]')).toHaveCount(0);
});

test("no horizontal scroll at 320px wide", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/", "/contacto", "/terapias/terapia-de-prueba"]) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("unknown pages show the 404 with the site's header", async ({ page }) => {
  const response = await page.goto("/no-existe");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Página no encontrada" })).toBeVisible();
  await expect(page.getByRole("banner")).toBeVisible();
});

test("invalid form links show the 404", async ({ page }) => {
  for (const path of ["/ficha/no-es-un-token", "/encuesta/8b9d2c41-0000-4a7b-9c1d-2e4f6a8b0c1d"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.getByRole("heading", { name: "Página no encontrada" })).toBeVisible();
  }
});

test("pages carry a per-request CSP nonce and security headers", async ({ request }) => {
  const [first, second] = await Promise.all([request.get("/"), request.get("/")]);
  const csp = first.headers()["content-security-policy"] ?? "";
  expect(csp).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
  expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
  expect(second.headers()["content-security-policy"]).not.toBe(csp);
  expect(first.headers()["strict-transport-security"]).toContain("max-age=");
  expect(first.headers()["x-frame-options"]).toBe("DENY");
});
