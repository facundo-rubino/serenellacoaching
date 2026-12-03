"use client";

import { type FormEvent, type ReactNode, startTransition, useActionState } from "react";
import type { FormState } from "@/shared/lib/form-state";
import styles from "./public-form.module.scss";

type PublicFormProps = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  children: ReactNode;
  submitLabel: string;
  successTitle: string;
  successText: string;
  id?: string;
};

export function PublicForm({
  action,
  children,
  submitLabel,
  successTitle,
  successText,
  id,
}: PublicFormProps) {
  const [state, formAction, pending] = useActionState(action, {});

  // With JavaScript we submit from onSubmit: React resets a <form action> after every
  // submission, which wiped what the person typed when the server answered with an error.
  // `action` stays as the no-JavaScript fallback.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  };

  if (state.ok) {
    return (
      <div id={id} className={styles.success} role="status">
        <h2>{successTitle}</h2>
        <p>{successText}</p>
      </div>
    );
  }

  return (
    <form id={id} action={formAction} onSubmit={submit} className={styles.form}>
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
      <button type="submit" disabled={pending} aria-disabled={pending}>
        {pending ? "Enviando..." : submitLabel}
      </button>
    </form>
  );
}
