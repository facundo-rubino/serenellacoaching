"use client";

import { useState } from "react";
import { adminUi as ui } from "@/features/admin-shell";
import styles from "./clients.module.scss";

export function CopyEmails({ emails, total }: { emails: string[]; total: number }) {
  const [copied, setCopied] = useState(false);
  if (total === 0) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(emails.join(", "));
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      window.prompt("Copiá los emails:", emails.join(", "));
    }
  }

  return (
    <div className={styles.copyEmails}>
      <button
        type="button"
        className={ui.buttonSecondary}
        onClick={copy}
        disabled={emails.length === 0}
      >
        {copied ? "¡Copiados!" : `Copiar emails (${emails.length})`}
      </button>
      <small>
        {emails.length === total
          ? "Todos aceptaron recibir novedades."
          : `Solo los que aceptaron recibir novedades: ${emails.length} de ${total}.`}
      </small>
    </div>
  );
}
