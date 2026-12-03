export const THEME_STORAGE_KEY = "admin-theme";

export const themeChoices = [
  { value: "light", label: "Claro" },
  { value: "dark", label: "Oscuro" },
  { value: "auto", label: "Automático" },
] as const;

export type ThemeChoice = (typeof themeChoices)[number]["value"];

export function parseThemeChoice(value: string | null): ThemeChoice {
  return value === "light" || value === "dark" ? value : "auto";
}

/**
 * Runs before the admin paints, so a saved light/dark choice never flashes the other mode.
 * Without a saved choice the CSS follows the device (prefers-color-scheme).
 */
export const themeBootScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.currentScript.parentElement.setAttribute("data-theme",t)}catch(e){}})();`;
