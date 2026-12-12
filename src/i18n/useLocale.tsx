import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type JSX,
  type ReactNode,
} from "react";
import { defaultLocale, localeStorageKey, pickLocale, type Locale } from "./locales";
import { messagesFor, type Messages } from "./messages";

type LocaleState = { locale: Locale; setLocale: (locale: Locale) => void };

const LocaleContext = createContext<LocaleState>({ locale: defaultLocale, setLocale: () => {} });

// Storage can throw (blocked cookies, some private modes); the site then just
// forgets the pick on reload.
const readSavedLocale = (): string | null => {
  try {
    return window.localStorage.getItem(localeStorageKey);
  } catch {
    return null;
  }
};

const saveLocale = (locale: Locale): void => {
  try {
    window.localStorage.setItem(localeStorageKey, locale);
  } catch {
    // Keep the language for this visit only.
  }
};

const browserLanguages = (): readonly string[] =>
  navigator.languages?.length ? navigator.languages : [navigator.language].filter(Boolean);

/** The language for this visit, decided before the first render. */
export const readInitialLocale = (): Locale => pickLocale(readSavedLocale(), browserLanguages());

/** Holds the page language. URLs stay the same in both languages. */
export function LocaleProvider({
  children,
  locale: initialLocale,
}: {
  children: ReactNode;
  /** Opens in this language instead of the saved or browser one. */
  locale?: Locale;
}): JSX.Element {
  const [locale, setLocaleState] = useState<Locale>(() => initialLocale ?? readInitialLocale());
  const setLocale = useCallback((next: Locale) => {
    saveLocale(next);
    setLocaleState(next);
  }, []);
  const value = useMemo(() => ({ locale, setLocale }), [locale, setLocale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export const useLocale = (): Locale => useContext(LocaleContext).locale;

export const useSetLocale = (): ((locale: Locale) => void) => useContext(LocaleContext).setLocale;

export const useMessages = (): Messages => messagesFor(useLocale());
