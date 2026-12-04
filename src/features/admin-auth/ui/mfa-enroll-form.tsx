"use client";

import Image from "next/image";
import { useActionState } from "react";
import { adminUi as ui } from "@/features/admin-shell";
import { startMfaEnrollmentAction, verifyMfaEnrollmentAction } from "../actions";
import type { AuthFormState, MfaEnrollState } from "../model/types";
import styles from "./auth.module.scss";
import { CodeField } from "./code-field";

const enrollInitialState: MfaEnrollState = {};
const verifyInitialState: AuthFormState = {};

/** Step 1: create the QR. Step 2: scan it and confirm with the first code. */
export function MfaEnrollForm() {
  const [enrollState, enrollAction, enrolling] = useActionState(
    startMfaEnrollmentAction,
    enrollInitialState,
  );
  const [verifyState, verifyAction, verifying] = useActionState(
    verifyMfaEnrollmentAction,
    verifyInitialState,
  );
  const ready = Boolean(enrollState.factorId && enrollState.qrCode);

  return (
    <>
      <form action={enrollAction} className={ui.form}>
        <button
          type="submit"
          className={ready ? ui.buttonSecondary : ui.buttonPrimary}
          disabled={enrolling}
        >
          {enrolling ? "Creando..." : ready ? "Crear otro QR" : "Crear el código QR"}
        </button>
        {enrollState.error ? (
          <p className={ui.error} role="alert">
            {enrollState.error}
          </p>
        ) : null}
      </form>

      {ready ? (
        <form action={verifyAction} className={ui.form}>
          <input type="hidden" name="factorId" value={enrollState.factorId} />
          <p className={ui.body}>{enrollState.message}</p>
          <div className={styles.qr}>
            <Image
              src={enrollState.qrCode!}
              alt="Código QR para la app de autenticación"
              width={200}
              height={200}
              unoptimized
            />
          </div>
          {enrollState.secret ? (
            <p className={styles.secret}>
              Si no podés escanearlo, escribí este código en la app:{" "}
              <code>{enrollState.secret}</code>
            </p>
          ) : null}
          <CodeField />
          {verifyState.error ? (
            <p className={ui.error} role="alert">
              {verifyState.error}
            </p>
          ) : null}
          <button type="submit" className={ui.buttonPrimary} disabled={verifying}>
            {verifying ? "Revisando..." : "Activar y entrar"}
          </button>
        </form>
      ) : null}
    </>
  );
}
