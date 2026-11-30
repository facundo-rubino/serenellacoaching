"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { importClientsAction, type ImportResult } from "@/lib/admin/import-actions";
import { compactRows, parseCsv, templateCsv } from "@/lib/admin/import-clients";
import styles from "../../../admin.module.scss";

type Rows = (string | number | boolean | null)[][];

async function readRows(file: File): Promise<Rows> {
  if (/\.csv$/i.test(file.name)) return parseCsv(await file.text());
  const { readSheet } = await import("read-excel-file/browser");
  const data = await readSheet(file);
  return data.map((row) =>
    row.map((cell) => {
      if (cell instanceof Date) return cell.toISOString().slice(0, 10);
      return cell as string | number | boolean | null;
    }),
  );
}

function downloadTemplate() {
  const url = URL.createObjectURL(new Blob([templateCsv()], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "plantilla-clientes.csv" });
  a.click();
  URL.revokeObjectURL(url);
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function ImportForm() {
  const [rows, setRows] = useState<Rows | null>(null);
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState("");
  const [sessionsDone, setSessionsDone] = useState(true);
  const [pending, startTransition] = useTransition();

  function run(data: Rows, confirm: boolean, done = sessionsDone) {
    setError("");
    startTransition(async () => {
      try {
        const res = await importClientsAction({ rows: data, confirm, sessionsDone: done });
        setResult(res);
        if (res.error) setError(res.error);
      } catch {
        setError("Algo salió mal. Probá de nuevo; si se repite, avisale a Facundo.");
      }
    });
  }

  async function onFile(file: File | undefined) {
    setResult(null);
    setRows(null);
    setError("");
    if (!file) return;
    setFileName(file.name);
    try {
      const data = compactRows(await readRows(file)) as Rows;
      setRows(data);
      run(data, false);
    } catch {
      setError("No pude abrir el archivo. Tiene que ser Excel (.xlsx) o .csv.");
    }
  }

  if (result?.done) {
    return (
      <div className={styles.panel}>
        <h2>¡Listo!</h2>
        <ul className={styles.plainList}>
          <li>{plural(result.newClients, "cliente nuevo", "clientes nuevos")}</li>
          <li>{plural(result.updatedClients, "cliente completado", "clientes completados")}</li>
          {result.newPurchases > 0 && <li>{plural(result.newPurchases, "compra cargada", "compras cargadas")}</li>}
          {result.newSessions > 0 && <li>{plural(result.newSessions, "sesión registrada", "sesiones registradas")}</li>}
        </ul>
        <p><Link className={styles.primaryAction} href="/admin/clientes">Ver clientes</Link></p>
      </div>
    );
  }

  const nothingToDo = result && !result.error && result.newClients + result.updatedClients + result.newPurchases === 0;

  return (
    <div className={styles.stack}>
      <div className={styles.panel}>
        <h2>1. Elegí el archivo</h2>
        <p className={styles.helpText}>
          Puede ser la planilla que descargás de Hotmart o la plantilla de clientes completada.
        </p>
        <p>
          <button type="button" className={styles.secondaryButton} onClick={downloadTemplate}>
            Descargar plantilla para completar
          </button>
        </p>
        <label>
          Archivo (Excel o .csv)
          <input
            type="file"
            accept=".xlsx,.csv"
            disabled={pending}
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </label>
        {fileName && pending && !result && <p className={styles.helpText}>Revisando {fileName}…</p>}
      </div>

      {error && <p className={styles.error} role="alert">{error}</p>}

      {result && !result.error && rows && (
        <div className={styles.panel}>
          <h2>2. Revisá antes de guardar</h2>
          <p className={styles.helpText}>
            {result.format === "hotmart" ? "Reconocí una planilla de Hotmart." : "Reconocí la plantilla de clientes."}
          </p>
          <ul className={styles.plainList}>
            <li>Se van a agregar <strong>{plural(result.newClients, "cliente nuevo", "clientes nuevos")}</strong>.</li>
            <li>Se completan <strong>{plural(result.updatedClients, "cliente que ya tenías", "clientes que ya tenías")}</strong> (no se borra nada).</li>
            {result.format === "hotmart" && (
              <li><strong>{plural(result.newPurchases, "compra nueva", "compras nuevas")}</strong> (las que ya estaban no se repiten).</li>
            )}
          </ul>

          {result.format === "hotmart" && result.newPurchases > 0 && (
            <label>
              <input
                type="checkbox"
                checked={sessionsDone}
                onChange={(e) => {
                  setSessionsDone(e.target.checked);
                  run(rows, false, e.target.checked);
                }}
              />{" "}
              Estas sesiones ya las hice (se registran como sesiones a distancia)
            </label>
          )}

          {result.issues.length > 0 && (
            <details>
              <summary>{plural(result.issues.length, "fila no se va a cargar o tiene un aviso", "filas no se van a cargar o tienen avisos")} (ver)</summary>
              <ul className={styles.plainList}>
                {result.issues.slice(0, 100).map((issue) => (
                  <li key={`${issue.row}-${issue.message}`}>Fila {issue.row}: {issue.message}</li>
                ))}
              </ul>
            </details>
          )}

          {nothingToDo ? (
            <p>Todo lo de este archivo ya estaba cargado. No hay nada para agregar.</p>
          ) : (
            <p>
              <button type="button" className={styles.primaryAction} disabled={pending} onClick={() => run(rows, true)}>
                {pending ? "Guardando…" : "Guardar clientes"}
              </button>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
