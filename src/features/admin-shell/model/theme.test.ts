// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { parseThemeChoice, themeBootScript, THEME_STORAGE_KEY } from "./theme";

describe("admin theme", () => {
  it("only accepts light or dark; anything else follows the device", () => {
    expect(parseThemeChoice("light")).toBe("light");
    expect(parseThemeChoice("dark")).toBe("dark");
    expect(parseThemeChoice(null)).toBe("auto");
    expect(parseThemeChoice("<script>")).toBe("auto");
  });

  it("boot script applies a saved choice to its parent element", () => {
    document.body.innerHTML = "<div id='root'></div>";
    const root = document.getElementById("root")!;
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    const script = document.createElement("script");
    root.appendChild(script);
    Object.defineProperty(document, "currentScript", { value: script, configurable: true });
    new Function(themeBootScript)();
    expect(root.getAttribute("data-theme")).toBe("dark");
  });
});
