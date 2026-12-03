import Link from "next/link";
import { adminUi as ui } from "@/features/admin-shell";
import { groupByDay } from "../model/group-by-day";
import type { AgendaSession } from "../model/types";
import styles from "./agenda.module.scss";

function details(session: AgendaSession) {
  return [
    session.therapy_label ?? "Sin terapia",
    session.modality === "online" ? "Online" : "Presencial",
  ].join(" · ");
}

/** The latest sessions, grouped by day. Each one opens the client's file. */
export function AgendaPage({ sessions }: { sessions: AgendaSession[] }) {
  const days = groupByDay(sessions);

  return (
    <div className={ui.page}>
      <header className={ui.pageHeader}>
        <h1>Agenda</h1>
        <p>
          {sessions.length === 0
            ? "Acá vas a ver las sesiones que registres."
            : `Tus últimas ${sessions.length} sesiones`}
        </p>
        <div className={ui.buttonRow}>
          <Link className={ui.buttonPrimary} href="/admin/clientes/sesion">
            <span aria-hidden="true">+</span> Registrar sesión
          </Link>
        </div>
      </header>

      {days.length === 0 ? (
        <p className={ui.empty}>Todavía no registraste sesiones.</p>
      ) : (
        days.map((day) => (
          <section key={day.date} className={styles.day} aria-labelledby={`day-${day.date}`}>
            <h2 id={`day-${day.date}`} className={styles.dayTitle}>
              <time dateTime={day.date}>{day.label}</time>
            </h2>
            <ul className={ui.list}>
              {day.sessions.map((session) => {
                const name = session.clients?.full_name ?? "Cliente";
                return (
                  <li key={session.id}>
                    <Link className={ui.row} href={`/admin/clientes/${session.client_id}`}>
                      <span className={ui.avatar} aria-hidden="true">
                        {name.charAt(0).toUpperCase()}
                      </span>
                      <span className={ui.rowText}>
                        <strong>{name}</strong>
                        <small>{details(session)}</small>
                        {session.paid ? null : <span className={ui.tagWarning}>Sin pagar</span>}
                      </span>
                      <span className={ui.chevron} aria-hidden="true">
                        ›
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
