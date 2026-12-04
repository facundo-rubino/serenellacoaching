"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActivePath, mainTabs, moreItems, visibleItems } from "../model/navigation";
import { NavIcon } from "./nav-icon";
import styles from "./admin-shell.module.scss";

type AdminShellProps = {
  children: React.ReactNode;
  isOwner: boolean;
};

/**
 * Phone: floating pill bar with Inicio, Clientes, Agenda and Más (spec 009).
 * Wide screens: sidebar with every section, so nothing is two clicks away.
 */
export function AdminShell({ children, isOwner }: AdminShellProps) {
  const pathname = usePathname();
  const [home, clients, agenda, more] = mainTabs;
  const sidebarItems = [home, clients, agenda, ...visibleItems(moreItems, isOwner), more];

  const linkProps = (href: string, groupMore: boolean) => {
    const active = isActivePath(pathname, href, groupMore);
    return {
      className: active ? styles.active : undefined,
      "aria-current": active ? ("page" as const) : undefined,
    };
  };

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar} aria-label="Menú del administrador">
        <div className={styles.brand}>
          <span aria-hidden="true">S</span>
          <strong>Serenella</strong>
        </div>
        <nav className={styles.sidebarNav} aria-label="Secciones">
          {sidebarItems.map((item) => (
            <Link key={item.href} href={item.href} {...linkProps(item.href, false)}>
              <NavIcon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </aside>

      <main className={styles.main}>{children}</main>

      <nav className={styles.tabBar} aria-label="Navegación principal">
        {mainTabs.map((tab) => (
          <Link key={tab.href} href={tab.href} {...linkProps(tab.href, true)}>
            <NavIcon name={tab.icon} />
            <span>{tab.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
