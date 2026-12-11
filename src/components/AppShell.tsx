import {
  cloneElement,
  createContext,
  createRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type JSX,
  type ReactNode,
  type ReactElement,
} from "react";
import {
  useLocation,
  useNavigate,
  useNavigationType,
  useOutlet,
  type NavigationType,
} from "react-router-dom";
import { CSSTransition, TransitionGroup } from "react-transition-group";
import type { CSSTransitionClassNames } from "react-transition-group/CSSTransition";
import { getPageMeta, TAB_TITLE } from "../data/pageMeta";
import { localizeProject, projects } from "../data/projects";
import { localeFromPath, localizePath, stripLocale } from "../i18n/locales";
import { parseOnePagePath, sectionPath } from "../onepage/sections";
import { useActiveSection } from "../onepage/useActiveSection";
import { PageLocaleProvider } from "../i18n/useLocale";
import styles from "../styles/layout.module.scss";
import { applyTheme, type Theme } from "../theme/theme";
import { BackgroundCanvas } from "./BackgroundCanvas";
import { Footer } from "./Footer";
import { Navigation } from "./Navigation";

export type TransitionDirection = "forward" | "backward";

const InitialRouteReadyContext = createContext<(() => void) | null>(null);

export function InitialRouteContent({ children }: { children: ReactNode }): JSX.Element {
  const markInitialRouteReady = useContext(InitialRouteReadyContext);

  useEffect(() => {
    markInitialRouteReady?.();
  }, [markInitialRouteReady]);

  return <>{children}</>;
}

type TransitionHistory = {
  browserIndex: number | null;
  currentKey: string;
  direction: TransitionDirection;
  entries: string[];
  index: number;
};

const readBrowserHistoryIndex = (): number | null => {
  if (typeof window === "undefined") return null;
  const index = (window.history.state as { idx?: unknown } | null)?.idx;
  return typeof index === "number" && Number.isFinite(index) ? index : null;
};

const createTransitionHistory = (
  locationKey: string,
  browserIndex: number | null,
): TransitionHistory => ({
  browserIndex,
  currentKey: locationKey,
  direction: "forward",
  entries: [locationKey],
  index: 0,
});

const resolveTransitionDirection = (
  navigationType: NavigationType,
  locationKey: string,
  history: TransitionHistory,
  targetBrowserIndex: number | null,
): TransitionDirection => {
  if (locationKey === history.currentKey) {
    history.browserIndex = targetBrowserIndex;
    return history.direction;
  }

  if (navigationType === "PUSH") {
    history.entries.splice(history.index + 1);
    history.entries.push(locationKey);
    history.index = history.entries.length - 1;
    history.direction = "forward";
  } else if (navigationType === "REPLACE") {
    history.entries[history.index] = locationKey;
    history.direction = "forward";
  } else {
    const knownIndex = history.entries.indexOf(locationKey);
    if (
      history.browserIndex !== null &&
      targetBrowserIndex !== null &&
      targetBrowserIndex !== history.browserIndex
    ) {
      history.direction = targetBrowserIndex < history.browserIndex ? "backward" : "forward";
    } else if (knownIndex >= 0) {
      history.direction = knownIndex < history.index ? "backward" : "forward";
    } else {
      history.direction = "backward";
    }

    if (knownIndex >= 0) {
      history.index = knownIndex;
    } else if (history.direction === "forward") {
      history.entries.splice(history.index + 1, 0, locationKey);
      history.index += 1;
    } else {
      history.entries.splice(history.index, 0, locationKey);
    }
  }

  history.browserIndex = targetBrowserIndex;
  history.currentKey = locationKey;
  return history.direction;
};

export function AppShell(): JSX.Element {
  const location = useLocation();
  const navigationType = useNavigationType();
  const outlet = useOutlet();
  const pagePath = stripLocale(location.pathname);
  const locale = localeFromPath(location.pathname);
  // TEST: the one page stays mounted (no slide) while its address changes with the section in view.
  const onePage = parseOnePagePath(pagePath);
  const isOnePage = onePage !== null;
  const routeKey = isOnePage ? `one-page-${locale}` : location.key;
  const activeSection = useActiveSection(isOnePage);
  const navigate = useNavigate();
  const nodeRef = useMemo(() => createRef<HTMLElement>(), [routeKey]);
  const transitionHistoryRef = useRef<TransitionHistory | null>(null);
  const [theme, setTheme] = useState<Theme>("dark");
  const [initialRouteReady, setInitialRouteReady] = useState(false);
  const markInitialRouteReady = useCallback(() => {
    setInitialRouteReady(true);
  }, []);

  if (transitionHistoryRef.current === null) {
    transitionHistoryRef.current = createTransitionHistory(
      location.key,
      readBrowserHistoryIndex(),
    );
  }

  useEffect(() => {
    applyTheme(theme, document.body);
  }, [theme]);

  // TEST: keep the address bar on the section in view, so Back and shared links keep the place.
  useEffect(() => {
    if (!onePage || onePage.slug || !activeSection || activeSection === onePage.section) return;
    navigate(localizePath(sectionPath(activeSection), locale) + location.search, { replace: true });
  }, [activeSection]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    const meta = getPageMeta(
      location.pathname,
      projects.map((project) => localizeProject(project, locale)),
    );
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (description) description.content = meta.description;
    document.title = TAB_TITLE;
  }, [location.pathname, locale]);

  const direction = resolveTransitionDirection(
    navigationType,
    location.key,
    transitionHistoryRef.current,
    readBrowserHistoryIndex(),
  );
  const appearClasses: CSSTransitionClassNames = {
    appear: styles.forwardEnter,
    appearActive: styles.forwardEnterActive,
  };
  const transitionClasses: CSSTransitionClassNames =
    direction === "forward"
      ? {
          ...appearClasses,
          enter: styles.forwardEnter,
          enterActive: styles.forwardEnterActive,
          exit: styles.forwardExit,
          exitActive: styles.forwardExitActive,
        }
      : {
          ...appearClasses,
          enter: styles.backwardEnter,
          enterActive: styles.backwardEnterActive,
          exit: styles.backwardExit,
          exitActive: styles.backwardExitActive,
        };
  const showRoute = (): void => {
    nodeRef.current?.removeAttribute("aria-hidden");
    nodeRef.current?.removeAttribute("inert");
  };
  const hideRoute = (): void => {
    nodeRef.current?.setAttribute("aria-hidden", "true");
    nodeRef.current?.setAttribute("inert", "");
  };

  return (
    <div className={styles.layout}>
      <BackgroundCanvas
        // TEST: lively behind the introduction only; calm again behind the projects and contact.
        lively={isOnePage ? (activeSection ?? onePage.section) === "home" : pagePath === "/"} ready={initialRouteReady} theme={theme} />
      <Navigation
        activeSection={isOnePage ? (activeSection ?? onePage.section) : null}
        onToggleTheme={() => setTheme((current) => (current === "dark" ? "white" : "dark"))}
        theme={theme}
      />
      <InitialRouteReadyContext.Provider value={markInitialRouteReady}>
        <div className={styles.routeStage}>
          <TransitionGroup
            component={null}
            childFactory={(child) =>
              cloneElement(
                child as ReactElement<{ classNames?: CSSTransitionClassNames }>,
                { classNames: transitionClasses },
              )
            }
          >
            <CSSTransition
              appear
              classNames={transitionClasses}
              key={routeKey}
              nodeRef={nodeRef}
              onEnter={showRoute}
              onExit={hideRoute}
              timeout={500}
              unmountOnExit
            >
              <main className={styles.route} ref={nodeRef}>
                <PageLocaleProvider value={locale}>{outlet}</PageLocaleProvider>
              </main>
            </CSSTransition>
          </TransitionGroup>
        </div>
      </InitialRouteReadyContext.Provider>
      <Footer />
    </div>
  );
}
