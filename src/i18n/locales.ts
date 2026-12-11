// Shared by the app and by the build step that writes one HTML file per route
// (scripts/create-route-pages.mjs). Keep runtime imports out of this file.

export const locales = ["en", "pl"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

/** localStorage key for the language the visitor picked with the PL/EN switch. */
export const localeStorageKey = "locale";

export const isLocale = (value: unknown): value is Locale =>
  typeof value === "string" && (locales as readonly string[]).includes(value);

/**
 * The language a page opens in: the visitor's own pick if they made one, else
 * the first Polish or English entry in the browser's language list, else English.
 */
export const pickLocale = (saved: string | null, browserLanguages: readonly string[]): Locale => {
  if (isLocale(saved)) return saved;
  for (const language of browserLanguages) {
    const base = language.toLowerCase().split("-")[0];
    if (isLocale(base)) return base;
  }
  return defaultLocale;
};

const polishPrefix = /^\/pl(?=\/|$)/;

/** Polish pages used to live under /pl, and those links are still out there. Returns the current URL for one. */
export const stripPolishPrefix = (pathname: string): string =>
  pathname.replace(polishPrefix, "") || "/";

export const otherLocale = (locale: Locale): Locale => (locale === "en" ? "pl" : "en");
