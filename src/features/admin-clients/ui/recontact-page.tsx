import Link from "next/link";
import { adminUi as ui } from "@/features/admin-shell";
import { recontactMessage } from "../model/messages";
import { whatsappUrl } from "../model/phone";
import { formatSince } from "../model/session-summary";
import type { ClientRow } from "../model/types";

type RecontactPageProps = {
  rows: { client: Pick<ClientRow, "id" | "full_name" | "phone">; days: number }[];
  thresholdDays: number;
};

export function RecontactPage({ rows, thresholdDays }: RecontactPageProps) {
  return (
    <div className={ui.page}>
      <header className={ui.pageHeader}>
        <Link className={ui.backLink} href="/admin/clientes">
          <span aria-hidden="true">←</span> Clientes
        </Link>
        <h1>Para volver a contactar</h1>
        <p>No vienen hace más de {thresholdDays} días.</p>
      </header>

      {rows.length === 0 ? (
        <p className={ui.empty}>No hay nadie para contactar por ahora.</p>
      ) : (
        <ul className={ui.list}>
          {rows.map(({ client, days }) => {
            const whatsapp = whatsappUrl(client.phone, recontactMessage(client.full_name));
            return (
              <li key={client.id} className={ui.row}>
                <span className={ui.avatar} aria-hidden="true">
                  {client.full_name.charAt(0).toUpperCase()}
                </span>
                <Link className={ui.rowText} href={`/admin/clientes/${client.id}`}>
                  <strong>{client.full_name}</strong>
                  <small>Última sesión {formatSince(days)}</small>
                </Link>
                {whatsapp ? (
                  <a
                    className={ui.buttonSecondary}
                    href={whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WhatsApp
                  </a>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
