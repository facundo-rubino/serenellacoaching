"use client";

import { adminUi as ui } from "@/features/admin-shell";
import type { ImportResult } from "../import-action";
import { plural } from "./import-file";

type ImportPreviewProps = {
  result: ImportResult;
  pending: boolean;
  sessionsDone: boolean;
  onSessionsDoneChange: (checked: boolean) => void;
  onConfirm: () => void;
};

/** Step 2: what the file would add or complete, before anything is saved. */
export function ImportPreview({
  result,
  pending,
  sessionsDone,
  onSessionsDoneChange,
  onConfirm,
}: ImportPreviewProps) {
  const nothingToDo = result.newClients + result.updatedClients + result.newPurchases === 0;

  return (
    <section className={`${ui.card} ${ui.form}`} aria-labelledby="import-step-2">
      <h2 id="import-step-2">2. Revisá antes de guardar</h2>
      <p className={ui.body}>
        {result.format === "hotmart"
          ? "Reconocí una planilla de Hotmart."
          : "Reconocí la plantilla de clientes."}
      </p>
      <ul className={ui.bullets}>
        <li>
          Se van a agregar{" "}
          <strong>{plural(result.newClients, "cliente nuevo", "clientes nuevos")}</strong>.
        </li>
        <li>
          Se completan{" "}
          <strong>
            {plural(result.updatedClients, "cliente que ya tenías", "clientes que ya tenías")}
          </strong>{" "}
          (no se borra nada).
        </li>
        {result.format === "hotmart" ? (
          <li>
            <strong>{plural(result.newPurchases, "compra nueva", "compras nuevas")}</strong> (las
            que ya estaban no se repiten).
          </li>
        ) : null}
      </ul>

      {result.format === "hotmart" && result.newPurchases > 0 ? (
        <label className={ui.check}>
          <input
            type="checkbox"
            checked={sessionsDone}
            onChange={(event) => onSessionsDoneChange(event.target.checked)}
          />
          Estas sesiones ya las hice (se registran como sesiones a distancia)
        </label>
      ) : null}

      {result.issues.length > 0 ? (
        <details>
          <summary>
            {plural(
              result.issues.length,
              "fila no se va a cargar o tiene un aviso",
              "filas no se van a cargar o tienen avisos",
            )}{" "}
            (ver)
          </summary>
          <ul className={ui.bullets}>
            {result.issues.slice(0, 100).map((issue) => (
              <li key={`${issue.row}-${issue.message}`}>
                Fila {issue.row}: {issue.message}
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {nothingToDo ? (
        <p className={ui.body}>
          Todo lo de este archivo ya estaba cargado. No hay nada para agregar.
        </p>
      ) : (
        <div className={ui.buttonRow}>
          <button type="button" className={ui.buttonPrimary} disabled={pending} onClick={onConfirm}>
            {pending ? "Guardando…" : "Guardar clientes"}
          </button>
        </div>
      )}
    </section>
  );
}
