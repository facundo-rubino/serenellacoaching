import { expect, expectAccessible, resetFakeSupabase, submissions, test } from "./fixtures";

const INTAKE_TOKEN = "3f0c7a52-4d1e-4b8a-9a63-0f1e2d3c4b5a";
const SURVEY_TOKEN = "8b9d2c41-6e3f-4a7b-9c1d-2e4f6a8b0c1d";

test.beforeEach(resetFakeSupabase);

test("contact form: an error keeps what was typed, then it sends", async ({ page }) => {
  await page.goto("/contacto");
  const form = page.locator("#formulario");

  await form.getByLabel("Nombre").fill("Ana Pérez");
  await form.getByLabel("¿En qué te puedo acompañar?").fill("Quiero consultar por reiki.");
  await form.getByRole("button", { name: "Enviar" }).click();

  await expect(form.getByRole("alert")).toContainText("WhatsApp o un email");
  await expect(form.getByLabel("Nombre")).toHaveValue("Ana Pérez");
  await expect(form.getByLabel("¿En qué te puedo acompañar?")).toHaveValue(
    "Quiero consultar por reiki.",
  );

  await form.getByLabel("WhatsApp", { exact: true }).fill("099 123 456");
  await form.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByRole("status")).toContainText("¡Gracias por escribir!");

  expect(await submissions()).toEqual([
    expect.objectContaining({ form: "inquiry", p_full_name: "Ana Pérez", p_kind: "contacto" }),
  ]);
});

test("course page form sends an inquiry about that course", async ({ page }) => {
  await page.goto("/cursos/curso-de-prueba");
  await page.getByLabel("Nombre").fill("Luis");
  await page.getByLabel(/Email/).fill("luis@example.com");
  await page.getByRole("button", { name: "Quiero participar" }).click();
  await expect(page.getByRole("status")).toBeVisible();

  expect(await submissions()).toEqual([
    expect.objectContaining({ form: "inquiry", p_kind: "curso", p_email: "luis@example.com" }),
  ]);
});

test("intake form (ficha) can be completed with a valid link", async ({ page }) => {
  await page.goto(`/ficha/${INTAKE_TOKEN}`);
  await expect(page.getByRole("heading", { name: "Hola Ana" })).toBeVisible();
  await expectAccessible(page);

  await page.getByLabel("Nombre y apellido").fill("Ana Pérez");
  await page.getByLabel("¿Cómo me conociste?").selectOption("instagram");
  await page.getByLabel(/Acepto que Serenella/).check();
  await page.getByRole("button", { name: "Enviar mis datos" }).click();
  await expect(page.getByRole("status")).toContainText("¡Listo, gracias!");

  expect(await submissions()).toEqual([
    expect.objectContaining({ form: "intake", p_referral_source: "instagram", p_consent: true }),
  ]);
});

test("survey can be answered with a valid link", async ({ page }) => {
  await page.goto(`/encuesta/${SURVEY_TOKEN}`);
  await expectAccessible(page);
  await page.getByLabel("4: Muy bien").check();
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByRole("status")).toContainText("¡Gracias por contarme!");

  expect(await submissions()).toEqual([expect.objectContaining({ form: "survey", p_score: 4 })]);
});

test("the sixth submission from the same visitor in a few minutes is held back", async ({
  page,
}) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": "198.51.100.23" });
  for (let i = 1; i <= 6; i++) {
    await page.goto("/contacto");
    const form = page.locator("#formulario");
    await form.getByLabel("Nombre").fill(`Persona ${i}`);
    await form.getByLabel("WhatsApp", { exact: true }).fill("099 000 000");
    await form.getByRole("button", { name: "Enviar" }).click();
    if (i < 6) await expect(page.getByRole("status")).toBeVisible();
    else await expect(form.getByRole("alert")).toContainText("Esperá unos minutos");
  }
  expect(await submissions()).toHaveLength(5);
});
