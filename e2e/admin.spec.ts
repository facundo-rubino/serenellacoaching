import { signInAsAdmin } from "./admin-session";
import { expect, expectAccessible, test } from "./fixtures";

// Admin look (spec 009): every screen in light and dark, accessible and inside the CSP.

const screens = [
  { path: "/admin", heading: null },
  { path: "/admin/clientes", heading: "Clientes" },
  { path: "/admin/clientes/55555555-5555-4555-8555-555555555555", heading: "Ana Pérez" },
  { path: "/admin/clientes/nuevo", heading: "Nuevo cliente" },
  { path: "/admin/clientes/sesion", heading: "Registrar sesión" },
  { path: "/admin/clientes/recontactar", heading: "Para volver a contactar" },
  { path: "/admin/clientes/importar", heading: "Subir clientes desde un archivo" },
  { path: "/admin/sesiones", heading: "Agenda" },
  { path: "/admin/mas", heading: "Más" },
  { path: "/admin/consultas", heading: "Consultas" },
  { path: "/admin/sitio", heading: "Mi sitio" },
  { path: "/admin/avanzado", heading: "Avanzado" },
  { path: "/admin/login", heading: "Entrar a tu panel" },
  { path: "/admin/mfa/challenge", heading: "Código de seguridad" },
  { path: "/admin/mfa/enroll", heading: "Protegé tu panel" },
];

test.beforeEach(async ({ context }) => {
  await signInAsAdmin(context);
});

for (const scheme of ["light", "dark"] as const) {
  test.describe(`${scheme} mode`, () => {
    test.use({ colorScheme: scheme });

    for (const { path, heading } of screens) {
      test(`${path} renders and is accessible`, async ({ page }, testInfo) => {
        const response = await page.goto(path);
        expect(response?.status(), path).toBe(200);
        await expect(page).toHaveURL(new RegExp(`${path}$`));
        if (heading) {
          await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
        }
        await expectAccessible(page);
        await page.screenshot({
          path: testInfo.outputPath(`${path.replaceAll("/", "_")}-${scheme}.png`),
          fullPage: true,
        });
      });
    }
  });
}

test("the bottom bar has the four tabs on the phone", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "the bar only shows on narrow screens");
  await page.goto("/admin");
  const bar = page.getByRole("navigation", { name: "Navegación principal" });
  await expect(bar.getByRole("link")).toHaveText(["Inicio", "Clientes", "Agenda", "Más"]);
  await expect(bar.getByRole("link", { name: "Inicio" })).toHaveAttribute("aria-current", "page");
});

test("the theme choice is remembered and applied before paint", async ({ page }) => {
  await page.goto("/admin/mas");
  await page.getByText("Oscuro", { exact: true }).click();
  await expect(page.locator("[data-admin]")).toHaveAttribute("data-theme", "dark");

  await page.goto("/admin/clientes");
  // Set by the boot script before React hydrates.
  await expect(page.locator("[data-admin]")).toHaveAttribute("data-theme", "dark");

  await page.goto("/admin/mas");
  await page.getByText("Automático", { exact: true }).click();
  await expect(page.locator("[data-admin]")).not.toHaveAttribute("data-theme", /.+/);
});

test("the start screen shows today's sessions and what to do", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /^(Buen día|Buenas tardes|Buenas noches), Serenella$/,
  );

  const today = page.getByRole("region", { name: "Sesiones de hoy" });
  await expect(today.getByRole("link", { name: /Ana Pérez/ })).toHaveAttribute(
    "href",
    "/admin/clientes/55555555-5555-4555-8555-555555555555",
  );

  const todo = page.getByRole("region", { name: "Para hacer" });
  await expect(todo.getByText("Notas de la sesión con Ana Pérez")).toBeVisible();
  await expect(todo.getByText("No viene hace 3 semanas")).toBeVisible();
  // Luis hasn't come in months: he belongs to "Hace tiempo que no vienen", not to the day's tasks.
  await expect(todo.getByText("Luis Gómez")).toHaveCount(0);
  await expect(page.getByText("Luis Gómez")).toBeVisible();
});

test("a client's file shows the sessions first and asks before deleting one", async ({ page }) => {
  await page.goto("/admin/clientes/55555555-5555-4555-8555-555555555555");
  const sessions = page.getByRole("region", { name: "Sesiones" });
  await expect(sessions.getByText("Llegó cansada; trabajamos respiración.")).toBeVisible();
  await expect(sessions.getByLabel("5 de 5")).toBeVisible();

  await sessions.getByRole("button", { name: "Eliminar sesión" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("¿Eliminar la sesión de Ana Pérez");
  await expect(dialog.getByRole("button", { name: "Cancelar" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("the agenda groups sessions by day and flags the unpaid ones", async ({ page }) => {
  await page.goto("/admin/sesiones");
  const today = page.getByRole("region", { name: "Hoy" });
  await expect(today.getByRole("link", { name: /Ana Pérez/ })).toHaveAttribute(
    "href",
    "/admin/clientes/55555555-5555-4555-8555-555555555555",
  );
  const older = page.getByRole("region", { name: "15 de julio" });
  await expect(older.getByText("Sin pagar")).toBeVisible();
  await expect(older.getByText("Sin terapia · Online")).toBeVisible();
});

test("inquiries show the pending ones first, with a ready WhatsApp reply", async ({ page }) => {
  await page.goto("/admin/consultas");
  const pending = page.getByRole("region", { name: /Sin responder/ });
  await expect(pending.getByRole("heading", { level: 2 })).toHaveText("Sin responder (1)");
  const marta = pending.getByRole("article", { name: "Marta Silva" });
  await expect(marta).toContainText("Curso: Reiki nivel 1");
  await expect(marta.getByRole("link", { name: "Responder por WhatsApp" })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/59898111222\?text=/,
  );
  await expect(marta.getByRole("button", { name: "Pasar a clientes" })).toBeVisible();

  const answered = page.getByRole("region", { name: "Respondidas" });
  await expect(answered.getByRole("link", { name: "Ver cliente" })).toHaveAttribute(
    "href",
    "/admin/clientes/55555555-5555-4555-8555-555555555555",
  );
});
