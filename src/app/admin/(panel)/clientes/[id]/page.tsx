import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminActionForm } from "../../../AdminActionForm";
import { requireAdmin } from "@/lib/admin/auth";
import {
  createSessionAction,
  deleteSessionAction,
  emailClientLinkAction,
  markPurchaseSessionDoneAction,
  setClientArchivedAction,
  updateClientAction,
} from "@/lib/admin/actions";
import { intakeMessage, surveyMessage } from "@/lib/admin/messages";
import { countryName, getClient, listClientPurchases, listClientNames, listClientPlaces, listClientSessions, listClientSummaries, listTherapies, listWhatsappMessages, whatsappUrl } from "@/lib/admin/clients";
import { formatSince, summarizeSessions } from "@/lib/admin/session-summary";
import { ClientFields, ClientSubmit } from "../ClientForm";
import { SessionFields } from "../SessionFields";
import styles from "../../../admin.module.scss";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Cliente",
};

const whatsappStatus = {
  received: "",
  sent: "Enviado",
  delivered: "Entregado",
  read: "Leído",
  failed: "No se pudo enviar",
} as const;

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const { supabase } = await requireAdmin();
  const client = await getClient(supabase, id);
  if (!client) notFound();

  const [places, people, therapies, sessions, whatsappMessages, purchases] = await Promise.all([
    listClientPlaces(supabase),
    listClientNames(supabase),
    listTherapies(supabase),
    listClientSessions(supabase, id),
    listWhatsappMessages(supabase, client.phone_wa),
    listClientPurchases(supabase, id),
  ]);
  const totalUsd = purchases.reduce((sum, p) => sum + (p.amount_usd ?? 0), 0);
  const summary = summarizeSessions(sessions, client.first_visit_date);
  const daysSince = (await listClientSummaries(supabase)).get(id)?.days_since_last ?? null;
  const sinceLabel = summary.firstVisit
    ? new Date(`${summary.firstVisit}T00:00:00`).toLocaleDateString("es-AR", {
        month: "long",
        year: "numeric",
      })
    : null;
  const whatsapp = whatsappUrl(client.phone);
  const archived = Boolean(client.archived_at);

  return (
    <section className={styles.dashboardOverview}>
      <header className={styles.adminHeader}>
        <div>
          <h1>{client.full_name}</h1>
          <p>
            <Link href="/admin/clientes">← Volver a clientes</Link>
            {archived ? " · Archivado" : ""}
            {client.country ? ` · ${countryName(client.country)}` : ""}
            {client.marketing_consent_at && !client.marketing_opt_out_at ? " · Acepta novedades" : ""}
          </p>
          {client.tags.length > 0 ? (
            <p style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {client.tags.map((tag) => (
                <Link key={tag} className={styles.statusBadge} href={`/admin/clientes?etiqueta=${encodeURIComponent(tag)}`}>
                  {tag}
                </Link>
              ))}
            </p>
          ) : null}
        </div>
        {whatsapp ? (
          <a
            className={styles.secondaryButton}
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
          >
            Abrir WhatsApp
          </a>
        ) : null}
      </header>

      <article className={styles.panel}>
        <h2>Ficha</h2>
        {client.intake_completed_at ? (
          <p>
            Completó su ficha el {new Date(client.intake_completed_at).toLocaleDateString("es-UY")}.
          </p>
        ) : (
          <>
            <p>
              Todavía no completó su ficha. Mandale el link para que cargue sus datos y su
              consentimiento.
            </p>
            <div className={styles.bigActions}>
              {client.phone ? (
                <a
                  className={styles.secondaryButton}
                  href={
                    whatsappUrl(
                      client.phone,
                      intakeMessage(client.full_name, client.intake_token),
                    ) ?? undefined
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
                  <ClientSubmit label="Mandar ficha por mail" />
                </AdminActionForm>
              ) : null}
            </div>
          </>
        )}
      </article>

      <AdminActionForm
        className={styles.editorForm}
        action={updateClientAction}
        successMessage="Cliente guardado."
      >
        <ClientFields client={client} cities={places.cities} areas={places.areas} people={people} tags={places.tags} />
        <ClientSubmit label="Guardar cambios" />
      </AdminActionForm>

      {purchases.length > 0 ? (
        <article className={styles.panel}>
          <h2>Compras</h2>
          <p>
            {purchases.length} {purchases.length === 1 ? "compra" : "compras"}
            {totalUsd > 0 ? ` · USD ${totalUsd.toLocaleString("es-UY", { maximumFractionDigits: 2 })} en total` : ""}
            {client.acquisition_campaign ? ` · llegó por el anuncio “${client.acquisition_campaign}”` : ""}
          </p>
          {purchases.map((purchase) => (
            <div key={purchase.id} className={styles.editorItem} style={{ display: "grid", gap: 8, padding: 14 }}>
              <span>
                {new Date(purchase.purchased_at).toLocaleDateString("es-AR")} · {purchase.product_label}
                {purchase.amount_usd !== null ? ` · USD ${purchase.amount_usd}` : ""}
                {purchase.source === "hotmart" ? " · Hotmart" : ""}
              </span>
              {purchase.session_id ? (
                <small>Sesión hecha ✓</small>
              ) : (
                <AdminActionForm action={markPurchaseSessionDoneAction} successMessage="Sesión registrada.">
                  <input type="hidden" name="id" value={purchase.id} />
                  <ClientSubmit label="Marcar sesión hecha" />
                </AdminActionForm>
              )}
            </div>
          ))}
        </article>
      ) : null}

      <article className={styles.panel}>
        <h2>Sesiones</h2>
        <p>
          {[
            sinceLabel ? `Viene desde ${sinceLabel}` : null,
            `${summary.sessionsCount} ${summary.sessionsCount === 1 ? "sesión" : "sesiones"}`,
            summary.lastVisit ? `última ${formatSince(daysSince)}` : null,
            summary.favoriteTherapy ? `suele elegir ${summary.favoriteTherapy}` : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>

        <AdminActionForm
          className={styles.editorForm}
          action={createSessionAction}
          successMessage="Sesión registrada."
          resetOnSuccess
        >
          <SessionFields clientId={client.id} therapies={therapies} />
          <ClientSubmit label="Registrar sesión" />
        </AdminActionForm>

        {sessions.map((session) => (
          <div
            key={session.id}
            className={styles.editorItem}
            style={{ display: "grid", gap: 8, padding: 14 }}
          >
            <AdminActionForm
              className={styles.deleteForm}
              action={deleteSessionAction}
              successMessage="Sesión eliminada."
              confirmation={{
                title: `¿Eliminar la sesión de ${client.full_name} del ${new Date(`${session.session_date}T00:00:00`).toLocaleDateString("es-AR")}?`,
                description: "Se borra del historial y no se puede deshacer.",
                confirmLabel: "Eliminar",
              }}
            >
              <input type="hidden" name="id" value={session.id} />
              <span>
                {new Date(`${session.session_date}T00:00:00`).toLocaleDateString("es-AR")} ·{" "}
                {session.therapy_label ?? "Sin terapia"}
                {session.modality === "online" ? " · Online" : ""}
                {session.paid ? "" : " · Sin pagar"}
              </span>
              <ClientSubmit label="Eliminar" />
            </AdminActionForm>
            {session.survey_answered_at ? (
              <p>
                Opinión: {"★".repeat(session.survey_score ?? 0)}
                {"☆".repeat(5 - (session.survey_score ?? 0))}
                {session.survey_comment ? ` · “${session.survey_comment}”` : ""}
              </p>
            ) : (
              <div className={styles.bigActions}>
                {client.phone ? (
                  <a
                    className={styles.secondaryButton}
                    href={
                      whatsappUrl(
                        client.phone,
                        surveyMessage(client.full_name, session.survey_token),
                      ) ?? undefined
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
                    <ClientSubmit label="Pedir opinión por mail" />
                  </AdminActionForm>
                ) : null}
              </div>
            )}
          </div>
        ))}
      </article>

      {whatsappMessages.length > 0 ? (
        <article className={styles.panel}>
          <h2>WhatsApp</h2>
          {client.whatsapp_opt_out ? <p>Pidió no recibir mensajes automáticos.</p> : null}
          <ul className={styles.plainList}>
            {whatsappMessages.map((message) => (
              <li key={message.id}>
                <span>
                  <strong>{message.direction === "in" ? "Te escribió" : "Enviado automático"}</strong>
                  {" · "}
                  {new Date(message.created_at).toLocaleString("es-UY", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  <br />
                  <small style={{ whiteSpace: "pre-wrap" }}>{message.body}</small>
                </span>
                <small>{whatsappStatus[message.status]}{message.error ? ` (${message.error})` : ""}</small>
              </li>
            ))}
          </ul>
        </article>
      ) : null}

      <AdminActionForm
        className={styles.deleteForm}
        action={setClientArchivedAction}
        successMessage={archived ? "Cliente restaurado." : "Cliente archivado."}
        confirmation={
          archived
            ? undefined
            : {
                title: `¿Archivar a ${client.full_name}?`,
                description:
                  "Deja de aparecer en la lista, pero no se pierde ningún dato ni su historial.",
                confirmLabel: "Archivar",
              }
        }
      >
        <input type="hidden" name="id" value={client.id} />
        <input type="hidden" name="archive" value={archived ? "false" : "true"} />
        <ClientSubmit label={archived ? "Restaurar cliente" : "Archivar cliente"} />
      </AdminActionForm>
    </section>
  );
}
