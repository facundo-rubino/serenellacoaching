import Link from "next/link";
import { adminUi as ui } from "@/features/admin-shell";
import { countryName } from "../model/client-info";
import { whatsappUrl } from "../model/phone";
import type { ClientRow } from "../model/types";
import styles from "./clients.module.scss";

export function ClientHeader({ client }: { client: ClientRow }) {
  const whatsapp = whatsappUrl(client.phone);
  const details = [
    client.archived_at ? "Archivado" : null,
    client.country ? countryName(client.country) : null,
    client.marketing_consent_at && !client.marketing_opt_out_at ? "Acepta novedades" : null,
  ].filter(Boolean);

  return (
    <header className={ui.pageHeader}>
      <Link className={ui.backLink} href="/admin/clientes">
        <span aria-hidden="true">←</span> Clientes
      </Link>
      <div className={styles.identity}>
        <span className={styles.bigAvatar} aria-hidden="true">
          {client.full_name.charAt(0).toUpperCase()}
        </span>
        <div>
          <h1>{client.full_name}</h1>
          {details.length > 0 ? <p>{details.join(" · ")}</p> : null}
        </div>
      </div>
      {client.tags.length > 0 ? (
        <p className={ui.tags}>
          {client.tags.map((tag) => (
            <Link
              key={tag}
              className={ui.tag}
              href={`/admin/clientes?etiqueta=${encodeURIComponent(tag)}`}
            >
              {tag}
            </Link>
          ))}
        </p>
      ) : null}
      {whatsapp ? (
        <div className={ui.buttonRow}>
          <a
            className={ui.buttonSecondary}
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
          >
            Abrir WhatsApp
          </a>
        </div>
      ) : null}
    </header>
  );
}
