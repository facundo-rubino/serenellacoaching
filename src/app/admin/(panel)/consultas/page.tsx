import Link from "next/link";
import { AdminActionForm } from "../../AdminActionForm";
import { requireAdmin } from "@/lib/admin/auth";
import { convertInquiryToClientAction, setInquiryHandledAction } from "@/lib/admin/actions";
import { listInquiries, whatsappUrl } from "@/lib/admin/clients";
import { inquiryReply } from "@/lib/admin/messages";
import { ClientSubmit } from "../clientes/ClientForm";
import styles from "../../admin.module.scss";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Consultas",
};

export default async function InquiriesPage() {
  const { supabase } = await requireAdmin();
  const inquiries = await listInquiries(supabase);
  const pending = inquiries.filter((inquiry) => !inquiry.handled_at).length;

  return (
    <section className={styles.dashboardOverview}>
      <header className={styles.adminHeader}>
        <div>
          <h1>Consultas</h1>
          <p>{pending === 0 ? "Respondiste todo 🌿" : `${pending} sin responder`} · Llegan desde el sitio y de números nuevos que te escriben por WhatsApp</p>
        </div>
      </header>

      {inquiries.length === 0 ? <p>Todavía no llegó ninguna consulta.</p> : null}

      {inquiries.map((inquiry) => {
        const whatsapp = whatsappUrl(inquiry.phone, inquiryReply(inquiry.full_name, inquiry.course_label));
        const date = new Date(inquiry.created_at).toLocaleDateString("es-UY", { day: "numeric", month: "long" });

        return (
          <article key={inquiry.id} className={styles.panel} style={inquiry.handled_at ? { opacity: 0.7 } : undefined}>
            <h2>{inquiry.full_name}</h2>
            <p>
              {date}
              {inquiry.course_label ? ` · Curso: ${inquiry.course_label}` : ""}
              {inquiry.kind === "whatsapp" ? " · Te escribió por WhatsApp" : " · Desde el sitio"}
              {inquiry.handled_at ? " · Respondida" : ""}
            </p>
            {inquiry.message ? <p style={{ whiteSpace: "pre-wrap" }}>{inquiry.message}</p> : null}
            <p>
              {[inquiry.phone, inquiry.email].filter(Boolean).join(" · ")}
            </p>

            <div className={styles.bigActions}>
              {whatsapp ? (
                <a className={styles.secondaryButton} href={whatsapp} target="_blank" rel="noopener noreferrer">
                  Responder por WhatsApp
                </a>
              ) : null}
              {inquiry.email ? (
                <a className={styles.secondaryButton} href={`mailto:${inquiry.email}`}>
                  Responder por mail
                </a>
              ) : null}
              {inquiry.client_id ? (
                <Link className={styles.secondaryButton} href={`/admin/clientes/${inquiry.client_id}`}>
                  Ver cliente
                </Link>
              ) : (
                <form action={convertInquiryToClientAction}>
                  <input type="hidden" name="id" value={inquiry.id} />
                  <ClientSubmit label="Pasar a clientes" />
                </form>
              )}
              <AdminActionForm
                action={setInquiryHandledAction}
                successMessage={inquiry.handled_at ? "Marcada como pendiente." : "Marcada como respondida."}
              >
                <input type="hidden" name="id" value={inquiry.id} />
                <input type="hidden" name="handled" value={inquiry.handled_at ? "false" : "true"} />
                <ClientSubmit label={inquiry.handled_at ? "Volver a pendiente" : "Ya la respondí"} />
              </AdminActionForm>
            </div>
          </article>
        );
      })}
    </section>
  );
}
