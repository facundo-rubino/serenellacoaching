"use client";

import { useEffect, useRef } from "react";
import ui from "./admin-ui.module.scss";
import styles from "./confirm-dialog.module.scss";

export type Confirmation = {
  title: string;
  description: string;
  confirmLabel?: string;
};

type ConfirmDialogProps = {
  confirmation: Confirmation;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Asks before something that can't be undone. Focus starts on "Cancelar" and stays inside. */
export function ConfirmDialog({ confirmation, pending, onCancel, onConfirm }: ConfirmDialogProps) {
  const cancelButton = useRef<HTMLButtonElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelButton.current?.focus();
  }, []);

  return (
    <div className={styles.backdrop} role="presentation" onMouseDown={onCancel}>
      <div
        className={styles.dialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="admin-confirm-title"
        aria-describedby="admin-confirm-description"
        onKeyDown={(event) => {
          if (event.key === "Escape") onCancel();
          if (event.key !== "Tab") return;
          if (event.shiftKey && document.activeElement === cancelButton.current) {
            event.preventDefault();
            confirmButton.current?.focus();
          } else if (!event.shiftKey && document.activeElement === confirmButton.current) {
            event.preventDefault();
            cancelButton.current?.focus();
          }
        }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <span className={styles.icon} aria-hidden="true">
          !
        </span>
        <div>
          <h2 id="admin-confirm-title">{confirmation.title}</h2>
          <p id="admin-confirm-description">{confirmation.description}</p>
        </div>
        <div className={styles.actions}>
          <button
            ref={cancelButton}
            type="button"
            className={ui.buttonSecondary}
            onClick={onCancel}
          >
            Cancelar
          </button>
          <button
            ref={confirmButton}
            type="button"
            className={ui.buttonDanger}
            disabled={pending}
            onClick={onConfirm}
          >
            {pending ? "Un momento..." : (confirmation.confirmLabel ?? "Eliminar")}
          </button>
        </div>
      </div>
    </div>
  );
}
