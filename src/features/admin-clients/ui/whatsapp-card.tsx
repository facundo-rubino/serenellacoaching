import { adminUi as ui } from "@/features/admin-shell";
import type { ClientRow, WhatsappMessageRow } from "../model/types";
import styles from "./clients.module.scss";

const statusLabel = {
  received: "",
  sent: "Enviado",
  delivered: "Entregado",
  read: "Leído",
  failed: "No se pudo enviar",
} as const;

type WhatsappCardProps = { client: ClientRow; messages: WhatsappMessageRow[] };

/** Automatic WhatsApp messages and replies. Hidden when there are none. */
export function WhatsappCard({ client, messages }: WhatsappCardProps) {
  if (messages.length === 0) return null;

  return (
    <section className={ui.card} aria-labelledby="whatsapp-title">
      <h2 id="whatsapp-title">WhatsApp</h2>
      {client.whatsapp_opt_out ? (
        <p className={ui.body}>Pidió no recibir mensajes automáticos.</p>
      ) : null}
      <ul className={styles.messages}>
        {messages.map((message) => (
          <li key={message.id} data-direction={message.direction}>
            <div className={styles.messageHead}>
              <strong>{message.direction === "in" ? "Te escribió" : "Enviado automático"}</strong>
              <small>
                {new Date(message.created_at).toLocaleString("es-UY", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </small>
            </div>
            {message.body ? <p>{message.body}</p> : null}
            {statusLabel[message.status] || message.error ? (
              <small className={message.status === "failed" ? styles.failed : ui.muted}>
                {statusLabel[message.status]}
                {message.error ? ` (${message.error})` : ""}
              </small>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
