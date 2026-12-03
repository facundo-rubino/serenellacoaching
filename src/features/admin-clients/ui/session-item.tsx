import { adminUi as ui, AdminActionForm } from "@/features/admin-shell";
import { deleteSessionAction, emailClientLinkAction } from "../actions";
import { surveyMessage } from "../model/messages";
import { whatsappUrl } from "../model/phone";
import type { ClientRow, ClientSessionRow } from "../model/types";
import { ClientSubmit } from "./client-fields";
import styles from "./clients.module.scss";

const formatDate = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString("es-AR");

/** One past session: what it was, its notes, the client's opinion (or how to ask for it). */
export function SessionItem({ client, session }: { client: ClientRow; session: ClientSessionRow }) {
  const score = session.survey_score ?? 0;

  return (
    <li className={styles.session}>
      <div className={styles.sessionHead}>
        <div className={ui.rowText}>
          <strong>{session.therapy_label ?? "Sin terapia"}</strong>
          <small>
            {formatDate(session.session_date)}
            {session.modality === "online" ? " · Online" : ""}
          </small>
        </div>
        {session.paid ? null : <span className={ui.tagWarning}>Sin pagar</span>}
      </div>

      {session.notes ? <p className={styles.sessionNotes}>{session.notes}</p> : null}

      {session.survey_answered_at ? (
        <p className={ui.body}>
          Opinión:{" "}
          <span aria-label={`${score} de 5`}>
            {"★".repeat(score)}
            {"☆".repeat(5 - score)}
          </span>
          {session.survey_comment ? ` · “${session.survey_comment}”` : ""}
        </p>
      ) : (
        <div className={ui.buttonRow}>
          {client.phone ? (
            <a
              className={ui.buttonSecondary}
              href={
                whatsappUrl(client.phone, surveyMessage(client.full_name, session.survey_token)) ??
                undefined
              }
              target="_blank"
              rel="noopener noreferrer"
            >
              Pedir opinión por WhatsApp
            </a>
          ) : null}
          {client.email ? (
            <AdminActionForm
              action={emailClientLinkAction}
              successMessage="Mail enviado."
              pendingMessage="Enviando mail..."
            >
              <input type="hidden" name="kind" value="encuesta" />
              <input type="hidden" name="id" value={session.id} />
              <ClientSubmit label="Pedir opinión por mail" variant="secondary" />
            </AdminActionForm>
          ) : null}
        </div>
      )}

      <AdminActionForm
        className={styles.sessionDelete}
        action={deleteSessionAction}
        successMessage="Sesión eliminada."
        confirmation={{
          title: `¿Eliminar la sesión de ${client.full_name} del ${formatDate(session.session_date)}?`,
          description: "Se borra del historial y no se puede deshacer.",
          confirmLabel: "Eliminar",
        }}
      >
        <input type="hidden" name="id" value={session.id} />
        <button type="submit" className={ui.buttonQuiet}>
          Eliminar sesión
        </button>
      </AdminActionForm>
    </li>
  );
}
