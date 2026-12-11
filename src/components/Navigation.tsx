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
 * The top bar: contact icons on the left; the theme toggle and then the language
 * switch on the right. The 404 page also gets a link back to the one page.
 */
export function Navigation({ activeSection, theme, onToggleTheme }: NavigationProps): JSX.Element {
  const messages = useMessages();

  return (
    <nav aria-label={messages.nav.label} className={styles.navigation}>
      {activeSection === null && (
        <Link className={styles.home} to="/">
          {messages.nav.home}
        </Link>
      )}
      <ContactLinks />
      <div className={styles.controls}>
        <ThemeControl onToggle={onToggleTheme} theme={theme} />
        <LanguageSwitch />
      </div>
    </nav>
  );
}
