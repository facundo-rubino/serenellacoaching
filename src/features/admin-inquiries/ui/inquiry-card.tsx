import Link from "next/link";
import { inquiryReply, whatsappUrl } from "@/features/admin-clients";
import { adminUi as ui, AdminActionForm, AdminSubmitButton } from "@/features/admin-shell";
import { convertInquiryToClientAction, setInquiryHandledAction } from "../actions";
import { inquiryContext } from "../model/inquiry-info";
import type { InquiryRow } from "../model/types";
import styles from "./inquiries.module.scss";

/** One inquiry: who wrote, what they asked, and the ways to answer. */
export function InquiryCard({ inquiry }: { inquiry: InquiryRow }) {
  const handled = Boolean(inquiry.handled_at);
  const whatsapp = whatsappUrl(
    inquiry.phone,
    inquiryReply(inquiry.full_name, inquiry.course_label),
  );
  const titleId = `inquiry-${inquiry.id}`;

  return (
    <article className={`${ui.card} ${handled ? styles.handled : ""}`} aria-labelledby={titleId}>
      <header className={styles.head}>
        <span className={ui.avatar} aria-hidden="true">
          {inquiry.full_name.charAt(0).toUpperCase()}
        </span>
        <div className={ui.rowText}>
          <h3 id={titleId}>{inquiry.full_name}</h3>
          <small>{inquiryContext(inquiry)}</small>
        </div>
      </header>

      {inquiry.message ? <p className={styles.message}>{inquiry.message}</p> : null}
      {inquiry.phone || inquiry.email ? (
        <p className={ui.muted}>{[inquiry.phone, inquiry.email].filter(Boolean).join(" · ")}</p>
      ) : null}

      <div className={styles.actions}>
        {whatsapp ? (
          <a
            className={handled ? ui.buttonSecondary : ui.buttonPrimary}
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
          >
            Responder por WhatsApp
          </a>
        ) : null}
        {inquiry.email ? (
          <a
            className={whatsapp || handled ? ui.buttonSecondary : ui.buttonPrimary}
            href={`mailto:${inquiry.email}`}
          >
            Responder por mail
          </a>
        ) : null}
        <AdminActionForm
          action={setInquiryHandledAction}
          successMessage={handled ? "Marcada como pendiente." : "Marcada como respondida."}
        >
          <input type="hidden" name="id" value={inquiry.id} />
          <input type="hidden" name="handled" value={handled ? "false" : "true"} />
          <AdminSubmitButton className={ui.buttonSecondary}>
            {handled ? "Volver a pendiente" : "Ya la respondí"}
          </AdminSubmitButton>
        </AdminActionForm>
        {inquiry.client_id ? (
          <Link className={ui.buttonQuiet} href={`/admin/clientes/${inquiry.client_id}`}>
            Ver cliente
          </Link>
        ) : (
          <form action={convertInquiryToClientAction}>
            <input type="hidden" name="id" value={inquiry.id} />
            <button type="submit" className={ui.buttonQuiet}>
              Pasar a clientes
            </button>
          </form>
        )}
      </div>
    </article>
  );
}
