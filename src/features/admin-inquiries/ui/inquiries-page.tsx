import { adminUi as ui } from "@/features/admin-shell";
import { splitInquiries } from "../model/inquiry-info";
import type { InquiryRow } from "../model/types";
import { InquiryCard } from "./inquiry-card";
import styles from "./inquiries.module.scss";

/** Inquiries from the site and from new WhatsApp numbers: pending first, answered below. */
export function InquiriesPage({ inquiries }: { inquiries: InquiryRow[] }) {
  const { pending, handled } = splitInquiries(inquiries);

  return (
    <div className={ui.page}>
      <header className={ui.pageHeader}>
        <h1>Consultas</h1>
        <p>Llegan desde el sitio y de números nuevos que te escriben por WhatsApp.</p>
      </header>

      {inquiries.length === 0 ? (
        <p className={ui.empty}>Todavía no llegó ninguna consulta.</p>
      ) : (
        <>
          <section className={styles.group} aria-labelledby="inquiries-pending">
            <h2 id="inquiries-pending" className={ui.sectionTitle}>
              Sin responder{pending.length > 0 ? ` (${pending.length})` : ""}
            </h2>
            {pending.length === 0 ? (
              <p className={ui.empty}>Respondiste todo.</p>
            ) : (
              pending.map((inquiry) => <InquiryCard key={inquiry.id} inquiry={inquiry} />)
            )}
          </section>

          {handled.length > 0 ? (
            <section className={styles.group} aria-labelledby="inquiries-handled">
              <h2 id="inquiries-handled" className={ui.sectionTitle}>
                Respondidas
              </h2>
              {handled.map((inquiry) => (
                <InquiryCard key={inquiry.id} inquiry={inquiry} />
              ))}
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
