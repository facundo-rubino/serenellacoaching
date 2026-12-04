import { describe, expect, it } from "vitest";
import { isActivePath, mainTabs, moreItems, visibleItems } from "./navigation";

describe("admin navigation", () => {
  it("has the four tabs of the bottom bar", () => {
    expect(mainTabs.map((tab) => tab.label)).toEqual(["Inicio", "Clientes", "Agenda", "Más"]);
  });

  it("marks Inicio only on the start screen", () => {
    expect(isActivePath("/admin", "/admin")).toBe(true);
    expect(isActivePath("/admin/clientes", "/admin")).toBe(false);
  });

  it("marks a section on its sub-pages but not on look-alike paths", () => {
    expect(isActivePath("/admin/clientes/123", "/admin/clientes")).toBe(true);
    expect(isActivePath("/admin/clientesx", "/admin/clientes")).toBe(false);
  });

  it("marks Más on the screens it groups", () => {
    expect(isActivePath("/admin/consultas", "/admin/mas")).toBe(true);
    expect(isActivePath("/admin/avanzado/x", "/admin/mas")).toBe(true);
    expect(isActivePath("/admin/clientes", "/admin/mas")).toBe(false);
  });

  it("in the sidebar marks Más only on its own screen", () => {
    expect(isActivePath("/admin/consultas", "/admin/mas", false)).toBe(false);
    expect(isActivePath("/admin/mas", "/admin/mas", false)).toBe(true);
  });

  it("hides owner-only screens from other admins", () => {
    expect(visibleItems(moreItems, false).map((item) => item.label)).toEqual([
      "Consultas",
      "Mi sitio",
    ]);
    expect(visibleItems(moreItems, true)).toHaveLength(3);
  });
});
