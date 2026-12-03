import Link from "next/link";
import type { HomeStats as HomeStatsData } from "../model/types";
import styles from "./home.module.scss";

function formatSince(days: number) {
  if (days < 365) return `hace ${Math.round(days / 30)} meses`;
  const years = Math.round(days / 365);
  return `hace ${years} año${years === 1 ? "" : "s"}`;
}

function Ranking({
  title,
  items,
  empty,
}: {
  title: string;
  items: HomeStatsData["topTherapies"];
  empty: string;
}) {
  return (
    <div className={styles.panel}>
      <h3>{title}</h3>
      {items.length === 0 ? (
        <p className={styles.muted}>{empty}</p>
      ) : (
        <ol className={styles.ranking}>
          {items.map((item) => (
            <li key={item.label}>
              <span>{item.label}</span>
              <strong>{item.count}</strong>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** What the start screen already showed before spec 009, now below the day's tasks. */
export function HomeStats({ stats }: { stats: HomeStatsData }) {
  const { satisfaction } = stats;

  return (
    <section className={styles.section} aria-labelledby="month-title">
      <div className={styles.sectionHeader}>
        <h2 id="month-title">Tu mes</h2>
      </div>

      <dl className={styles.metrics}>
        <div>
          <dt>Sesiones</dt>
          <dd>{stats.sessionsThisMonth}</dd>
        </div>
        <div>
          <dt>Clientes nuevos</dt>
          <dd>{stats.newClientsThisMonth}</dd>
        </div>
        <div>
          <dt>Activos</dt>
          <dd>{stats.activeClients}</dd>
        </div>
      </dl>
      <p className={styles.note}>Activos: vinieron en los últimos 60 días.</p>

      <div className={styles.panel}>
        <h3>Hace tiempo que no vienen</h3>
        {stats.toContact.length === 0 ? (
          <p className={styles.muted}>No hay nadie para contactar por ahora.</p>
        ) : (
          <ul className={styles.rows}>
            {stats.toContact.map(({ client, days, whatsapp }) => (
              <li key={client.id}>
                <Link href={`/admin/clientes/${client.id}`}>
                  <strong>{client.name}</strong>
                  <small>Última sesión {formatSince(days)}</small>
                </Link>
                {whatsapp ? (
                  <a
                    className={styles.smallButton}
                    href={whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WhatsApp
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <Link className={styles.more} href="/admin/clientes/recontactar">
          Ver todos
        </Link>
      </div>

      <div className={styles.panel}>
        <h3>Cómo se sienten tus clientes</h3>
        {satisfaction.average === null ? (
          <p className={styles.muted}>
            Todavía no hay opiniones. Después de una sesión, tocá “Pedir opinión” en la ficha del
            cliente.
          </p>
        ) : (
          <>
            <p>
              <strong>{satisfaction.average.toFixed(1)} de 5</strong> ·{" "}
              {satisfaction.count === 1 ? "1 opinión" : `${satisfaction.count} opiniones`} en los
              últimos 3 meses
            </p>
            <ul className={styles.rows}>
              {satisfaction.latestComments.map((row) => (
                <li key={row.id}>
                  <Link href={`/admin/clientes/${row.client.id}`}>
                    <strong>
                      {row.client.name} ·{" "}
                      <span aria-label={`${row.score} de 5`}>{"★".repeat(row.score)}</span>
                    </strong>
                    <small>“{row.comment}”</small>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <Ranking
        title="Terapias más elegidas este mes"
        items={stats.topTherapies}
        empty="Todavía no hay sesiones este mes."
      />
      <Ranking
        title="Ciudades de tus clientes"
        items={stats.topCities}
        empty="Cargá la ciudad de tus clientes para verla acá."
      />
    </section>
  );
}
