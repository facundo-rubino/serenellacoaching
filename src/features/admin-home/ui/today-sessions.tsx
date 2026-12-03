import Link from "next/link";
import type { TodaySession } from "../model/types";
import styles from "./home.module.scss";

const modalityLabel = { presencial: "Presencial", online: "Online" } as const;

export function TodaySessions({ sessions }: { sessions: TodaySession[] }) {
  return (
    <section className={styles.section} aria-labelledby="today-title">
      <div className={styles.sectionHeader}>
        <h2 id="today-title">Sesiones de hoy</h2>
        <Link href="/admin/sesiones">Ver agenda</Link>
      </div>

      {sessions.length === 0 ? (
        <div className={styles.empty}>
          <p>Hoy no tenés sesiones registradas.</p>
          <Link className={styles.primary} href="/admin/clientes/sesion">
            Registrar sesión
          </Link>
        </div>
      ) : (
        <ul className={styles.cards}>
          {sessions.map((session) => (
            <li key={session.id}>
              <Link className={styles.card} href={`/admin/clientes/${session.client.id}`}>
                <span className={styles.avatar} aria-hidden="true">
                  {session.client.name.charAt(0).toUpperCase()}
                </span>
                <span className={styles.cardText}>
                  <strong>{session.client.name}</strong>
                  <small>
                    {[session.therapy, modalityLabel[session.modality]].filter(Boolean).join(" · ")}
                  </small>
                </span>
                <span className={styles.chevron} aria-hidden="true">
                  ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
