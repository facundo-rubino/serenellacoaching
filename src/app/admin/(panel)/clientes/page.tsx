import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { countryName, daysSinceActivity, marketingEmails, listClientPlaces, listClientSummaries, listClients } from "@/lib/admin/clients";
import { referralSources } from "@/lib/admin/types";
import { CopyEmails } from "./CopyEmails";
import { formatSince } from "@/lib/admin/session-summary";
import styles from "../../admin.module.scss";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Clientes",
};

type SearchParams = Promise<{
  q?: string;
  city?: string;
  pais?: string;
  origen?: string;
  etiqueta?: string;
  ver?: string;
  estado?: string;
}>;

export default async function ClientsPage({ searchParams }: { searchParams: SearchParams }) {
  const { q, city, pais, origen, etiqueta, ver, estado } = await searchParams;
  const archived = estado === "archivados";
  const { supabase } = await requireAdmin();
  const [allClients, places, summaries] = await Promise.all([
    listClients(supabase, { q, city, country: pais, source: origen, tag: etiqueta, archived }),
    listClientPlaces(supabase),
    listClientSummaries(supabase),
  ]);

  const clients = allClients.filter((client) => {
    const summary = summaries.get(client.id);
    if (ver === "pendientes") return (summary?.pending_sessions ?? 0) > 0;
    if (ver === "sin-venir") {
      const days = daysSinceActivity(summary);
      return days !== null && days > 90;
    }
    return true;
  });
  const moreFilters = Boolean(city || pais || origen || etiqueta || ver || archived);

  return (
    <section className={styles.dashboardOverview}>
      <header className={styles.adminHeader}>
        <div>
          <h1>Clientes</h1>
          <p>{clients.length} {archived ? "archivados" : "activos"}</p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <Link className={styles.secondaryButton} href="/admin/clientes/sesion">Registrar sesión</Link>
          <Link className={styles.secondaryButton} href="/admin/clientes/recontactar">Para volver a contactar</Link>
          <Link className={styles.secondaryButton} href="/admin/clientes/importar">Subir desde un archivo</Link>
          <Link className={styles.secondaryButton} href="/admin/clientes/nuevo">+ Nuevo cliente</Link>
        </div>
      </header>

      <form className={styles.inlineForm} role="search">
        <label>
          Buscar por nombre, teléfono o email
          <input name="q" type="search" defaultValue={q ?? ""} />
        </label>
        <details open={moreFilters} style={{ width: "100%" }}>
          <summary>Filtrar</summary>
          <div className={styles.inlineForm}>
            <label>
              Mostrar
              <select name="ver" defaultValue={ver ?? ""}>
                <option value="">Todos</option>
                <option value="pendientes">Pagaron y falta la sesión</option>
                <option value="sin-venir">No vienen hace más de 3 meses</option>
              </select>
            </label>
            <label>
              País
              <select name="pais" defaultValue={pais ?? ""}>
                <option value="">Todos</option>
                {places.countries.map((item) => <option key={item} value={item}>{countryName(item)}</option>)}
              </select>
            </label>
            <label>
              Ciudad
              <select name="city" defaultValue={city ?? ""}>
                <option value="">Todas</option>
                {places.cities.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>
              Cómo llegó
              <select name="origen" defaultValue={origen ?? ""}>
                <option value="">Todos</option>
                {referralSources.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            {places.tags.length > 0 && (
              <label>
                Etiqueta
                <select name="etiqueta" defaultValue={etiqueta ?? ""}>
                  <option value="">Todas</option>
                  {places.tags.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
            )}
            <label>
              Clientes
              <select name="estado" defaultValue={estado ?? "activos"}>
                <option value="activos">Activos</option>
                <option value="archivados">Archivados</option>
              </select>
            </label>
          </div>
        </details>
        <button className={styles.secondaryButton} type="submit">Buscar</button>
        {(q || moreFilters) && <Link href="/admin/clientes">Limpiar</Link>}
      </form>

      {moreFilters && !archived ? <CopyEmails emails={marketingEmails(clients)} total={clients.length} /> : null}

      {clients.length === 0 ? (
        <p>No hay clientes para mostrar.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 8 }}>
          {clients.map((client) => (
            <li key={client.id}>
              <Link href={`/admin/clientes/${client.id}`} className={styles.editorItem} style={{ display: "grid", gap: 3, padding: 14 }}>
                <strong>{client.full_name}</strong>
                <small>
                  {[client.city, client.country && client.country !== "UY" ? countryName(client.country) : null, client.phone ?? client.email]
                    .filter(Boolean)
                    .join(" · ") || "Sin datos de contacto"}
                  {(() => {
                    const days = daysSinceActivity(summaries.get(client.id));
                    return days === null ? " · Todavía sin sesiones" : ` · Última vez ${formatSince(days)}`;
                  })()}
                </small>
                {(summaries.get(client.id)?.pending_sessions ?? 0) > 0 && (
                  <small className={styles.statusBadge} style={{ justifySelf: "start" }}>Pagó y falta la sesión</small>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
