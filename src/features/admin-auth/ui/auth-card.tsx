import type { ReactNode } from "react";
import { adminUi as ui } from "@/features/admin-shell";
import styles from "./auth.module.scss";

type AuthCardProps = {
  title: string;
  intro: string;
  children: ReactNode;
};

/** The centered card of the sign-in screens (login and the security code). */
export function AuthCard({ title, intro, children }: AuthCardProps) {
  return (
    <main className={styles.page}>
      <section className={`${ui.card} ${styles.card}`} aria-labelledby="auth-title">
        <span className={styles.brand} aria-hidden="true">
          S
        </span>
        <div className={ui.pageHeader}>
          <h1 id="auth-title">{title}</h1>
          <p>{intro}</p>
        </div>
        {children}
      </section>
    </main>
  );
}
