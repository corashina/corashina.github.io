export type Theme = "light" | "dark";

export const THEMES: readonly Theme[] = ["light", "dark"];

const STORAGE_KEY = "theme";
const LIGHT_QUERY = "(prefers-color-scheme: light)";

const isTheme = (value: unknown): value is Theme =>
  typeof value === "string" && (THEMES as readonly string[]).includes(value);

/** The visitor's saved pick, if they ever pressed the theme button. */
export function readSavedTheme(): Theme | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isTheme(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function saveTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Private mode or blocked storage: the pick lasts for this visit only.
  }
}

/** Light or dark, following the operating system / browser setting. */
export function readSystemTheme(): Theme {
  return typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia(LIGHT_QUERY).matches
    ? "light"
    : "dark";
}

export function readInitialTheme(): Theme {
  return readSavedTheme() ?? readSystemTheme();
}

/** Calls back when the system setting changes; returns the unsubscribe function. */
export function watchSystemTheme(onChange: (theme: Theme) => void): () => void {
  if (typeof window.matchMedia !== "function") return () => undefined;
  const query = window.matchMedia(LIGHT_QUERY);
  const listener = (): void => onChange(query.matches ? "light" : "dark");
  query.addEventListener?.("change", listener);
  return () => query.removeEventListener?.("change", listener);
}

/** The button switches between light and dark. */
export function nextTheme(theme: Theme): Theme {
  return THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length] ?? "light";
}

export function isLightTheme(theme: Theme): boolean {
  return theme === "light";
}

export function applyTheme(theme: Theme, root: HTMLElement): void {
  root.classList.remove(...THEMES);
  root.classList.add(theme);
  root.style.colorScheme = isLightTheme(theme) ? "light" : "dark";
}
