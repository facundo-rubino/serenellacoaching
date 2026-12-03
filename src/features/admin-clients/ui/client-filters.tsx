import Link from "next/link";
import { adminUi as ui } from "@/features/admin-shell";
import { referralSources } from "@/shared/lib/referral-sources";
import { countryName } from "../model/client-info";
import styles from "./clients.module.scss";

export type ClientFilterValues = {
  q?: string;
  city?: string;
  pais?: string;
  origen?: string;
  etiqueta?: string;
  ver?: string;
  estado?: string;
};

type ClientFiltersProps = {
  values: ClientFilterValues;
  places: { countries: string[]; cities: string[]; tags: string[] };
  filtered: boolean;
};

/** Search plus the extra filters, which stay folded unless one is in use. */
export function ClientFilters({ values, places, filtered }: ClientFiltersProps) {
  return (
    <form className={`${ui.form} ${styles.search}`} role="search">
      <label>
        Buscar por nombre, teléfono o email
        <span className={styles.searchRow}>
          <input name="q" type="search" defaultValue={values.q ?? ""} />
          <button className={ui.buttonSecondary} type="submit">
            Buscar
          </button>
        </span>
      </label>

      <details open={filtered}>
        <summary>Filtrar</summary>
        <div className={styles.filterGrid}>
          <label>
            Mostrar
            <select name="ver" defaultValue={values.ver ?? ""}>
              <option value="">Todos</option>
              <option value="pendientes">Pagaron y falta la sesión</option>
              <option value="sin-venir">No vienen hace más de 3 meses</option>
            </select>
          </label>
          <label>
            País
            <select name="pais" defaultValue={values.pais ?? ""}>
              <option value="">Todos</option>
              {places.countries.map((item) => (
                <option key={item} value={item}>
                  {countryName(item)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ciudad
            <select name="city" defaultValue={values.city ?? ""}>
              <option value="">Todas</option>
              {places.cities.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label>
            Cómo llegó
            <select name="origen" defaultValue={values.origen ?? ""}>
              <option value="">Todos</option>
              {referralSources.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          {places.tags.length > 0 ? (
            <label>
              Etiqueta
              <select name="etiqueta" defaultValue={values.etiqueta ?? ""}>
                <option value="">Todas</option>
                {places.tags.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label>
            Clientes
            <select name="estado" defaultValue={values.estado ?? "activos"}>
              <option value="activos">Activos</option>
              <option value="archivados">Archivados</option>
            </select>
          </label>
        </div>
        <div className={ui.buttonRow}>
          <button className={ui.buttonSecondary} type="submit">
            Aplicar filtros
          </button>
          {values.q || filtered ? (
            <Link className={ui.buttonQuiet} href="/admin/clientes">
              Limpiar
            </Link>
          ) : null}
        </div>
      </details>
    </form>
  );
}
