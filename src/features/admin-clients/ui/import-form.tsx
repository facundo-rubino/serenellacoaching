"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { adminUi as ui } from "@/features/admin-shell";
import { importClientsAction, type ImportResult } from "../import-action";
import { compactRows } from "../model/import-clients";
import { downloadTemplate, plural, readRows, type Rows } from "./import-file";
import { ImportPreview } from "./import-preview";

/** Spec 007: choose a file, review what will change, then save. */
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
      <section className={ui.card} aria-labelledby="import-done">
        <h2 id="import-done">¡Listo!</h2>
        <ul className={ui.bullets}>
          <li>{plural(result.newClients, "cliente nuevo", "clientes nuevos")}</li>
          <li>{plural(result.updatedClients, "cliente completado", "clientes completados")}</li>
          {result.newPurchases > 0 ? (
            <li>{plural(result.newPurchases, "compra cargada", "compras cargadas")}</li>
          ) : null}
          {result.newSessions > 0 ? (
            <li>{plural(result.newSessions, "sesión registrada", "sesiones registradas")}</li>
          ) : null}
        </ul>
        <Link className={ui.buttonPrimary} href="/admin/clientes">
          Ver clientes
        </Link>
      </section>
    );
  }

  return (
    <>
      <section className={`${ui.card} ${ui.form}`} aria-labelledby="import-step-1">
        <h2 id="import-step-1">1. Elegí el archivo</h2>
        <p className={ui.body}>
          Puede ser la planilla que descargás de Hotmart o la plantilla de clientes completada.
        </p>
        <div className={ui.buttonRow}>
          <button type="button" className={ui.buttonSecondary} onClick={downloadTemplate}>
            Descargar plantilla para completar
          </button>
        </div>
        <label>
          Archivo (Excel o .csv)
          <input
            type="file"
            accept=".xlsx,.csv"
            disabled={pending}
            onChange={(event) => onFile(event.target.files?.[0])}
          />
        </label>
        {fileName && pending && !result ? (
          <p className={ui.muted} role="status">
            Revisando {fileName}…
          </p>
        ) : null}
      </section>

      {error ? (
        <p className={ui.error} role="alert">
          {error}
        </p>
      ) : null}

      {result && !result.error && rows ? (
        <ImportPreview
          result={result}
          pending={pending}
          sessionsDone={sessionsDone}
          onSessionsDoneChange={(checked) => {
            setSessionsDone(checked);
            run(rows, false, checked);
          }}
          onConfirm={() => run(rows, true)}
        />
      ) : null}
    </>
  );
}
