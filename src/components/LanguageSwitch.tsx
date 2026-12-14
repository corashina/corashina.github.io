import type { JSX } from "react";
import { flushSync } from "react-dom";
import { otherLocale, type Locale } from "../i18n/locales";
import { useLocale, useMessages, useSetLocale } from "../i18n/useLocale";
import styles from "../styles/layout.module.scss";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Fades the page from one language into the other where the browser can; otherwise swaps at once. */
const switchWithFade = (apply: () => void): void => {
  const canFade =
    typeof document.startViewTransition === "function" &&
    !window.matchMedia?.(REDUCED_MOTION_QUERY).matches;
  if (!canFade) {
    apply();
    return;
  }
  document.startViewTransition(() => flushSync(apply));
};

/** Shows the same page in the other language and remembers the pick. */
export function LanguageSwitch(): JSX.Element {
  const target = otherLocale(useLocale());
  const setLocale = useSetLocale();
  const { language } = useMessages();
  const switchTo = (locale: Locale) => switchWithFade(() => setLocale(locale));

  return (
    <button
      aria-label={language.switchLabel}
      className={styles.languageSwitch}
      lang={target}
      onClick={() => switchTo(target)}
      type="button"
    >
      {language.switchText}
    </button>
  );
}
