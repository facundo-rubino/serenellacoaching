"use client";

import { useActionState } from "react";
import { adminUi as ui } from "@/features/admin-shell";
import { verifyMfaChallengeAction } from "../actions";
import type { AuthFormState } from "../model/types";
import { CodeField } from "./code-field";

const initialState: AuthFormState = {};

export function MfaChallengeForm() {
  const [state, formAction, pending] = useActionState(verifyMfaChallengeAction, initialState);

  return (
    <form action={formAction} className={ui.form}>
      <CodeField />
      {state.error ? (
        <p className={ui.error} role="alert">
          {state.error}
        </p>
      ) : null}
      <button type="submit" className={ui.buttonPrimary} disabled={pending}>
        {pending ? "Revisando..." : "Entrar"}
      </button>
    </form>
  );
}
