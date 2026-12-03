import { adminUi as ui, AdminActionForm } from "@/features/admin-shell";
import { createSessionAction } from "../actions";
import { formatSince, summarizeSessions } from "../model/session-summary";
import type { ClientRow, ClientSessionRow } from "../model/types";
import { ClientSubmit } from "./client-fields";
import { SessionFields } from "./session-fields";
import { SessionItem } from "./session-item";
import styles from "./clients.module.scss";

type SessionsCardProps = {
  client: ClientRow;
  sessions: ClientSessionRow[];
  therapies: { id: string; title: string }[];
  daysSince: number | null;
};

export function SessionsCard({ client, sessions, therapies, daysSince }: SessionsCardProps) {
  const summary = summarizeSessions(sessions, client.first_visit_date);
  const since = summary.firstVisit
    ? new Date(`${summary.firstVisit}T00:00:00`).toLocaleDateString("es-AR", {
        month: "long",
        year: "numeric",
      })
    : null;

  return (
    <section className={ui.card} aria-labelledby="sessions-title">
      <h2 id="sessions-title">Sesiones</h2>
      <p className={ui.body}>
        {[
          since ? `Viene desde ${since}` : null,
          `${summary.sessionsCount} ${summary.sessionsCount === 1 ? "sesión" : "sesiones"}`,
          summary.lastVisit ? `última ${formatSince(daysSince)}` : null,
          summary.favoriteTherapy ? `suele elegir ${summary.favoriteTherapy}` : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>

      <details className={styles.newSession}>
        <summary>Registrar una sesión</summary>
        <AdminActionForm
          className={ui.form}
          action={createSessionAction}
          successMessage="Sesión registrada."
          resetOnSuccess
        >
          <SessionFields clientId={client.id} therapies={therapies} />
          <ClientSubmit label="Registrar sesión" />
        </AdminActionForm>
      </details>

      {sessions.length > 0 ? (
        <ul className={styles.sessionList}>
          {sessions.map((session) => (
            <SessionItem key={session.id} client={client} session={session} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}
