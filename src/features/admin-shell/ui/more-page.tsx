import Link from "next/link";
import { moreItems, visibleItems } from "../model/navigation";
import { NavIcon } from "./nav-icon";
import { ThemePicker } from "./theme-picker";
import styles from "./more-page.module.scss";

type MorePageProps = {
  isOwner: boolean;
  name: string | null;
  email: string | null;
  signOutAction: () => Promise<void>;
};

/** "Más": everything that doesn't fit in the four tabs, the theme and signing out. */
export function MorePage({ isOwner, name, email, signOutAction }: MorePageProps) {
  return (
    <div className={styles.page}>
      <h1>Más</h1>

      <nav aria-label="Otras secciones">
        <ul className={styles.list}>
          {visibleItems(moreItems, isOwner).map((item) => (
            <li key={item.href}>
              <Link href={item.href}>
                <span className={styles.icon}>
                  <NavIcon name={item.icon} />
                </span>
                <span>{item.label}</span>
                <span aria-hidden="true">›</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href="/" target="_blank">
              <span className={styles.icon}>
                <NavIcon name="globe" />
              </span>
              <span>Ver el sitio público</span>
              <span aria-hidden="true">↗</span>
            </Link>
          </li>
        </ul>
      </nav>

      <section className={styles.card}>
        <ThemePicker />
      </section>

      <section className={styles.card}>
        <p className={styles.identity}>
          <strong>{name || "Administradora"}</strong>
          {email ? <small>{email}</small> : null}
        </p>
        <form action={signOutAction}>
          <button type="submit" className={styles.signOut}>
            Cerrar sesión
          </button>
        </form>
      </section>
    </div>
  );
}
