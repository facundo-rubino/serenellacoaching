"use client";

import { useActionState, type ReactNode } from "react";
import type { FormState } from "@/lib/forms/actions";
import styles from "./PublicForm.module.scss";

type PublicFormProps = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  children: ReactNode;
  submitLabel: string;
  successTitle: string;
  successText: string;
  id?: string;
};

export function PublicForm({ action, children, submitLabel, successTitle, successText, id }: PublicFormProps) {
  const [state, formAction, pending] = useActionState(action, {});

  if (state.ok) {
    return (
      <div id={id} className={styles.success} role="status">
        <h2>{successTitle}</h2>
        <p>{successText}</p>
      </div>
    );
  }

  return (
    <form id={id} action={formAction} className={styles.form}>
      {children}
      <label className={styles.trap} aria-hidden="true">
        No completar
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      {state.error ? (
        <p className={styles.error} role="alert">
          {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={pending}>
        {pending ? "Enviando..." : submitLabel}
      </button>
    </form>
  );
}
