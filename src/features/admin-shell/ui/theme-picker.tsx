"use client";

import { useSyncExternalStore } from "react";
import {
  parseThemeChoice,
  THEME_STORAGE_KEY,
  themeChoices,
  type ThemeChoice,
} from "../model/theme";
import styles from "./more-page.module.scss";

const CHANGE_EVENT = "admin-theme-change";

function readChoice(): ThemeChoice {
  try {
    return parseThemeChoice(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "auto";
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function saveChoice(choice: ThemeChoice) {
  const root = document.querySelector<HTMLElement>("[data-admin]");
  if (choice === "auto") root?.removeAttribute("data-theme");
  else root?.setAttribute("data-theme", choice);
  try {
    if (choice === "auto") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, choice);
  } catch {
    // Private browsing: the choice lasts until the page is closed.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function ThemePicker() {
  const choice = useSyncExternalStore(subscribe, readChoice, () => "auto" as const);

  return (
    <fieldset className={styles.themePicker}>
      <legend>Apariencia</legend>
      <div>
        {themeChoices.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name="admin-theme"
              value={option.value}
              checked={choice === option.value}
              onChange={() => saveChoice(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      <small>Automático sigue la configuración del celular o la computadora.</small>
    </fieldset>
  );
}
