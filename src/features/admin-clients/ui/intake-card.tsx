import { adminUi as ui, AdminActionForm } from "@/features/admin-shell";
import { emailClientLinkAction } from "../actions";
import { intakeMessage } from "../model/messages";
import { whatsappUrl } from "../model/phone";
import type { ClientRow } from "../model/types";
import { ClientSubmit } from "./client-fields";

/** The client's own form (ficha): done, or the links to send it. */
export function IntakeCard({ client }: { client: ClientRow }) {
  return (
    <section className={ui.card} aria-labelledby="intake-title">
      <h2 id="intake-title">Ficha</h2>
      {client.intake_completed_at ? (
        <p className={ui.body}>
          <span className={ui.tagSuccess}>Completa</span> Completó su ficha el{" "}
          {new Date(client.intake_completed_at).toLocaleDateString("es-UY")}.
        </p>
      ) : (
        <>
          <p className={ui.body}>
            Todavía no completó su ficha. Mandale el link para que cargue sus datos y su
            consentimiento.
          </p>
          <div className={ui.buttonRow}>
            {client.phone ? (
              <a
                className={ui.buttonSecondary}
                href={
                  whatsappUrl(client.phone, intakeMessage(client.full_name, client.intake_token)) ??
                  undefined
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                Mandar ficha por WhatsApp
              </a>
            ) : null}
            {client.email ? (
              <AdminActionForm
                action={emailClientLinkAction}
                successMessage="Mail enviado."
                pendingMessage="Enviando mail..."
              >
                <input type="hidden" name="kind" value="ficha" />
                <input type="hidden" name="id" value={client.id} />
                <ClientSubmit label="Mandar ficha por mail" variant="secondary" />
              </AdminActionForm>
            ) : null}
          </div>
        </>
      )}
    </section>
  );
}
