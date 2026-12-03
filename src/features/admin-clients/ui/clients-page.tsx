import Link from "next/link";
import { adminUi as ui } from "@/features/admin-shell";
import { countryName, daysSinceActivity, marketingEmails } from "../model/client-info";
import { formatSince } from "../model/session-summary";
import type { ClientRow, ClientSummaryRow } from "../model/types";
import { ClientFilters, type ClientFilterValues } from "./client-filters";
import { CopyEmails } from "./copy-emails";
import styles from "./clients.module.scss";

type ClientsPageProps = {
  clients: ClientRow[];
  summaries: Map<string, ClientSummaryRow>;
  places: { countries: string[]; cities: string[]; tags: string[] };
  filters: ClientFilterValues;
};

function contactLine(client: ClientRow, summary: ClientSummaryRow | undefined) {
  const place = [
    client.city,
    client.country && client.country !== "UY" ? countryName(client.country) : null,
    client.phone ?? client.email,
  ]
    .filter(Boolean)
    .join(" · ");
  const days = daysSinceActivity(summary);
  const visit = days === null ? "Todavía sin sesiones" : `Última vez ${formatSince(days)}`;
  return [place || "Sin datos de contacto", visit].join(" · ");
}

export function ClientsPage({ clients, summaries, places, filters }: ClientsPageProps) {
  const archived = filters.estado === "archivados";
  const filtered = Boolean(
    filters.city || filters.pais || filters.origen || filters.etiqueta || filters.ver || archived,
  );

  return (
    <div className={ui.page}>
      <header className={ui.pageHeader}>
        <h1>Clientes</h1>
        <p>
          {clients.length} {archived ? "archivados" : "activos"}
        </p>
        <div className={styles.headerActions}>
          <Link className={ui.buttonPrimary} href="/admin/clientes/nuevo">
            <span aria-hidden="true">+</span> Nuevo cliente
          </Link>
          <Link className={ui.buttonSecondary} href="/admin/clientes/sesion">
            Registrar sesión
          </Link>
        </div>
        <nav className={ui.buttonRow} aria-label="Otras tareas con clientes">
          <Link className={ui.buttonQuiet} href="/admin/clientes/recontactar">
            Para volver a contactar
          </Link>
          <Link className={ui.buttonQuiet} href="/admin/clientes/importar">
            Subir desde un archivo
          </Link>
        </nav>
      </header>

      <ClientFilters values={filters} places={places} filtered={filtered} />

      {filtered && !archived ? (
        <CopyEmails emails={marketingEmails(clients)} total={clients.length} />
      ) : null}

      {clients.length === 0 ? (
        <p className={ui.empty}>No hay clientes para mostrar.</p>
      ) : (
        <ul className={ui.list}>
          {clients.map((client) => {
            const summary = summaries.get(client.id);
            return (
              <li key={client.id}>
                <Link className={ui.row} href={`/admin/clientes/${client.id}`}>
                  <span className={ui.avatar} aria-hidden="true">
                    {client.full_name.charAt(0).toUpperCase()}
                  </span>
                  <span className={ui.rowText}>
                    <strong>{client.full_name}</strong>
                    <small>{contactLine(client, summary)}</small>
                    {(summary?.pending_sessions ?? 0) > 0 ? (
                      <span className={ui.tagWarning}>Pagó y falta la sesión</span>
                    ) : null}
                  </span>
                  <span className={ui.chevron} aria-hidden="true">
                    ›
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
