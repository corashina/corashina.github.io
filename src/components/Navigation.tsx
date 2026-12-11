import type { JSX } from "react";
import { Link } from "react-router-dom";
import type { SectionId } from "../onepage/sections";
import { useMessages } from "../i18n/useLocale";
import type { Theme } from "../theme/theme";
import styles from "../styles/layout.module.scss";
import { ContactLinks } from "./ContactLinks";
import { LanguageSwitch } from "./LanguageSwitch";
import { ThemeControl } from "./ThemeControl";

type NavigationProps = {
  /** The section in view on the one page; null on other pages (404). */
  activeSection: SectionId | null;
  theme: Theme;
  onToggleTheme: () => void;
};

/**
 * The top bar: the name on the left; contact icons, the language switch and the
 * theme toggle on the right. On the one page the name scrolls back to the top.
 */
export function Navigation({ activeSection, theme, onToggleTheme }: NavigationProps): JSX.Element {
  const messages = useMessages();
  const onePage = activeSection !== null;

  return (
    <nav aria-label={messages.nav.label} className={styles.navigation}>
      <Link
        className={styles.brand}
        onClick={(event) => {
          if (!onePage) return;
          event.preventDefault();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        to="/"
      >
        {messages.meta.name}
      </Link>
      <div className={styles.controls}>
        <ContactLinks />
        <LanguageSwitch />
        <ThemeControl onToggle={onToggleTheme} theme={theme} />
      </div>
    </nav>
  );
}
