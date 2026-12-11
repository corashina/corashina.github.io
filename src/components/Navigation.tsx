import type { JSX } from "react";
import { NavLink, useLocation } from "react-router-dom";
import type { SectionId } from "../onepage/sections";
import { useLocalizedPath, useMessages } from "../i18n/useLocale";
import type { Theme } from "../theme/theme";
import styles from "../styles/layout.module.scss";
import { ContactLinks } from "./ContactLinks";
import { LanguageSwitch } from "./LanguageSwitch";
import { ThemeControl } from "./ThemeControl";

type NavigationProps = {
  /** TEST: set on the one-page layout, where the links scroll to sections. */
  activeSection: SectionId | null;
  theme: Theme;
  onToggleTheme: () => void;
};

const links = [{ key: "home", to: "/", end: true }] as const;

export function Navigation({ activeSection, theme, onToggleTheme }: NavigationProps): JSX.Element {
  const location = useLocation();
  const messages = useMessages();
  const localize = useLocalizedPath();
  // TEST: one page, so no menu links, only the contact icons; other pages (404) keep a way back Home.
  const onePage = activeSection !== null;

  return (
    <nav aria-label={messages.nav.label} className={styles.navigation}>
      {onePage && (
        <a
          className={styles.brand}
          href={localize("/")}
          onClick={(event) => {
            event.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          {messages.meta.name}
        </a>
      )}
      <div className={styles.controls}>
        {onePage && <ContactLinks />}
        <LanguageSwitch />
        <ThemeControl onToggle={onToggleTheme} theme={theme} />
      </div>
      {!onePage && (
      <div className={styles.menu}>
        <ul>
          {!onePage && links.map(({ end, key, to }) => {
            const target = localize(to);
            return (
              <li key={to}>
                <NavLink
                  className={({ isActive }) => (isActive ? styles.active : undefined)}
                  end={end}
                  onClick={(event) => {
                    if ((location.pathname.replace(/\/$/, "") || "/") === target) {
                      event.preventDefault();
                    }
                  }}
                  to={target}
                >
                  {messages.nav[key]}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </div>
      )}
    </nav>
  );
}
