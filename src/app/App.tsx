import { lazy, Suspense, useEffect, type JSX } from "react";
import { Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AppShell, InitialRouteContent } from "../components/AppShell";
import { stripPolishPrefix } from "../i18n/locales";
import { LocaleProvider, useSetLocale } from "../i18n/useLocale";

const HomePage = lazy(() =>
  import("../pages/HomePage").then(({ HomePage }) => ({ default: HomePage })),
);
const WorksPage = lazy(() =>
  import("../pages/WorksPage").then(({ WorksPage }) => ({ default: WorksPage })),
);
const ProjectPage = lazy(() =>
  import("../pages/ProjectPage").then(({ ProjectPage }) => ({ default: ProjectPage })),
);
const ContactPage = lazy(() =>
  import("../pages/ContactPage").then(({ ContactPage }) => ({ default: ContactPage })),
);
const NotFoundPage = lazy(() =>
  import("../pages/NotFoundPage").then(({ NotFoundPage }) => ({ default: NotFoundPage })),
);

const withRouteFallback = (page: JSX.Element): JSX.Element => (
  <Suspense fallback={<span aria-hidden="true" />}>
    <InitialRouteContent>{page}</InitialRouteContent>
  </Suspense>
);

/**
 * Old Polish links (/pl/works/...) open the same page in Polish at its one URL.
 * The build also writes forwarding pages under /pl; this covers the rest.
 */
function LegacyPolishPath(): null {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const setLocale = useSetLocale();
  useEffect(() => {
    setLocale("pl");
    void navigate(stripPolishPrefix(pathname) + search + hash, { replace: true });
  }, [hash, navigate, pathname, search, setLocale]);
  return null;
}

export function App(): JSX.Element {
  return (
    <LocaleProvider>
      <Routes>
        <Route path="pl/*" element={<LegacyPolishPath />} />
        <Route element={<AppShell />}>
          <Route index element={withRouteFallback(<HomePage />)} />
          <Route path="works" element={withRouteFallback(<WorksPage />)} />
          <Route path="works/:slug" element={withRouteFallback(<ProjectPage />)} />
          <Route path="contact" element={withRouteFallback(<ContactPage />)} />
          <Route path="*" element={withRouteFallback(<NotFoundPage />)} />
        </Route>
      </Routes>
    </LocaleProvider>
  );
}
