import type { JSX } from "react";
import { otherLocale } from "../i18n/locales";
import { useLocale, useMessages, useSetLocale } from "../i18n/useLocale";
import styles from "../styles/layout.module.scss";

/** Shows the same page in the other language and remembers the pick. */
export function LanguageSwitch(): JSX.Element {
  const target = otherLocale(useLocale());
  const setLocale = useSetLocale();
  const { language } = useMessages();

  return (
    <button
      aria-label={language.switchLabel}
      className={styles.languageSwitch}
      lang={target}
      onClick={() => setLocale(target)}
      type="button"
    >
      {language.switchText}
    </button>
  );
}
