export type NavigationIconName =
  "home" | "users" | "calendar" | "inbox" | "globe" | "settings" | "more";

export type NavigationItem = {
  href: string;
  label: string;
  icon: NavigationIconName;
  ownerOnly?: boolean;
};

export const MORE_HREF = "/admin/mas";

/** The four tabs of the bottom bar (spec 009). */
export const mainTabs: NavigationItem[] = [
  { href: "/admin", label: "Inicio", icon: "home" },
  { href: "/admin/clientes", label: "Clientes", icon: "users" },
  { href: "/admin/sesiones", label: "Agenda", icon: "calendar" },
  { href: MORE_HREF, label: "Más", icon: "more" },
];

/** What "Más" groups on the phone; on wide screens the sidebar shows them directly. */
export const moreItems: NavigationItem[] = [
  { href: "/admin/consultas", label: "Consultas", icon: "inbox" },
  { href: "/admin/sitio", label: "Mi sitio", icon: "globe" },
  { href: "/admin/avanzado", label: "Avanzado", icon: "settings", ownerOnly: true },
];

export function visibleItems(items: NavigationItem[], isOwner: boolean) {
  return items.filter((item) => isOwner || !item.ownerOnly);
}

function isUnder(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Whether a link is the current section. On the phone "Más" also lights up on the screens it
 * groups; the sidebar lists those screens itself, so there `groupMore` is false.
 */
export function isActivePath(pathname: string, href: string, groupMore = true): boolean {
  if (href === "/admin") return pathname === href;
  if (href === MORE_HREF && groupMore) {
    return [MORE_HREF, ...moreItems.map((item) => item.href)].some((path) =>
      isUnder(pathname, path),
    );
  }
  return isUnder(pathname, href);
}
