import Link from "next/link";
import { adminUi as ui } from "@/features/admin-shell";
import { loginAdminWithGoogleAction } from "../actions";
import { loginErrorMessage } from "../model/types";
import { AuthCard } from "./auth-card";
import styles from "./auth.module.scss";

/** Sign in with Google. `error` comes from the URL and only picks a known message. */
export function LoginPage({ error }: { error?: string }) {
  const message = loginErrorMessage(error);

  return (
    <AuthCard title="Entrar a tu panel" intro="Tus clientes, tu agenda y tu sitio, en un lugar.">
      {message ? (
        <p className={ui.error} role="alert">
          {message}
        </p>
      ) : null}
      <form action={loginAdminWithGoogleAction} className={ui.form}>
        <button type="submit" className={ui.buttonPrimary}>
          Continuar con Google
        </button>
        <p className={styles.hint}>Usá la cuenta de Google habilitada para el panel.</p>
      </form>
      <Link className={ui.backLink} href="/">
        <span aria-hidden="true">←</span> Volver al sitio
      </Link>
    </AuthCard>
  );
}
