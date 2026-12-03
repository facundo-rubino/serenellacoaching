// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { FormState } from "@/shared/lib/form-state";
import { PublicForm } from "./public-form";

function renderForm(action: (state: FormState, data: FormData) => Promise<FormState>) {
  render(
    <PublicForm action={action} submitLabel="Enviar" successTitle="¡Gracias!" successText="Listo.">
      <label>
        Nombre
        <input name="full_name" />
      </label>
    </PublicForm>,
  );
  return { user: userEvent.setup(), name: screen.getByLabelText("Nombre") };
}

describe("PublicForm", () => {
  it("keeps what was typed when the server answers with an error", async () => {
    const action = vi.fn(async (_state: FormState, _data: FormData): Promise<FormState> => ({
      error: "Dejá un WhatsApp o un email.",
    }));
    const { user, name } = renderForm(action);

    await user.type(name, "Ana Pérez");
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Dejá un WhatsApp o un email.");
    expect(name).toHaveValue("Ana Pérez");
    expect(action.mock.calls[0]?.[1].get("full_name")).toBe("Ana Pérez");
  });

  it("shows the thank-you message on success", async () => {
    const { user } = renderForm(async () => ({ ok: true }));
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(await screen.findByRole("status")).toHaveTextContent("¡Gracias!");
  });

  it("sends the hidden honeypot field so bots can be detected", async () => {
    const action = vi.fn(async (_state: FormState, _data: FormData): Promise<FormState> => ({}));
    const { user } = renderForm(action);
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(action.mock.calls[0]?.[1].has("website")).toBe(true);
  });
});
