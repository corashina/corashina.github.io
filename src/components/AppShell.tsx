import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type JSX,
  type ReactNode,
} from "react";
import { useLocation, useNavigate, useOutlet } from "react-router-dom";
import { getPageMeta, TAB_TITLE } from "../data/pageMeta";
import { localizeProject, projects } from "../data/projects";
import { useLocale } from "../i18n/useLocale";
import { parseOnePagePath, sectionPath } from "../onepage/sections";
import { useActiveSection } from "../onepage/useActiveSection";
import styles from "../styles/layout.module.scss";
import {
  applyTheme,
  nextTheme,
  readInitialTheme,
  readSavedTheme,
  saveTheme,
  watchSystemTheme,
  type Theme,
} from "../theme/theme";
import { SlopLayer } from "../slop/SlopLayer";
import { BackgroundCanvas } from "./BackgroundCanvas";
import { Footer } from "./Footer";
import { Navigation } from "./Navigation";

const InitialRouteReadyContext = createContext<(() => void) | null>(null);

export function InitialRouteContent({ children }: { children: ReactNode }): JSX.Element {
  const markInitialRouteReady = useContext(InitialRouteReadyContext);

  useEffect(() => {
    markInitialRouteReady?.();
  }, [markInitialRouteReady]);

  return <>{children}</>;
}

/** `theme` fixes the starting theme instead of the saved or system one. */
export function AppShell({ theme: initialTheme }: { theme?: Theme } = {}): JSX.Element {
  const location = useLocation();
  const outlet = useOutlet();
  const locale = useLocale();
  // The one page stays mounted while its address follows the section in view.
  const onePage = parseOnePagePath(location.pathname);
  const isOnePage = onePage !== null;
  const activeSection = useActiveSection(isOnePage);
  const navigate = useNavigate();
  const [theme, setTheme] = useState<Theme>(() => initialTheme ?? readInitialTheme());
  const [initialRouteReady, setInitialRouteReady] = useState(false);
  const markInitialRouteReady = useCallback(() => {
    setInitialRouteReady(true);
  }, []);

  useLayoutEffect(() => {
    applyTheme(theme, document.body);
  }, [theme]);

  // Until the visitor picks a theme, follow the system light/dark setting live.
  useEffect(
    () =>
      watchSystemTheme((systemTheme) => {
        if (readSavedTheme() === null) setTheme(systemTheme);
      }),
    [],
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // Keep the address bar on the section in view, so Back and shared links keep the place.
  useEffect(() => {
    if (!onePage || onePage.slug || !activeSection || activeSection === onePage.section) return;
    void navigate(sectionPath(activeSection) + location.search, { replace: true });
  }, [activeSection]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const meta = getPageMeta(
      location.pathname,
      projects.map((project) => localizeProject(project, locale)),
      locale,
    );
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (description) description.content = meta.description;
    // The tab shows only the name; link previews (og:title) keep each page's own title.
    document.title = TAB_TITLE;
  }, [location.pathname, locale]);

  return (
    <div className={styles.layout}>
      <BackgroundCanvas
        // Lively behind the introduction only; calm again behind the projects.
        lively={isOnePage ? (activeSection ?? onePage.section) === "home" : false}
        ready={initialRouteReady}
        theme={theme}
      />
      <Navigation
        activeSection={isOnePage ? (activeSection ?? onePage.section) : null}
        onToggleTheme={() =>
          setTheme((current) => {
            const next = nextTheme(current);
            saveTheme(next);
            return next;
          })
        }
        theme={theme}
      />
      <InitialRouteReadyContext.Provider value={markInitialRouteReady}>
        <main className={styles.route}>{outlet}</main>
      </InitialRouteReadyContext.Provider>
      <Footer />
      <SlopLayer />
    </div>
  );
}
