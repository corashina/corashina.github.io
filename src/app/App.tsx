import { useEffect, type JSX } from "react";
import { Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AppShell, InitialRouteContent } from "../components/AppShell";
import { stripPolishPrefix } from "../i18n/locales";
import type { Locale } from "../i18n/locales";
import type { Theme } from "../theme/theme";
import { LocaleProvider, useSetLocale } from "../i18n/useLocale";
import { NotFoundPage } from "../pages/NotFoundPage";
import { OnePage } from "../pages/OnePage";

// The page ships in the main bundle: it is the whole site, and loading it
// separately made the footer jump down once it arrived.
const withRouteFallback = (page: JSX.Element): JSX.Element => (
  <InitialRouteContent>{page}</InitialRouteContent>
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

/** `locale` and `theme` fix the language and theme (the build uses them to write each page's HTML). */
export function App({ locale, theme }: { locale?: Locale; theme?: Theme } = {}): JSX.Element {
  return (
    <LocaleProvider locale={locale}>
      <Routes>
        <Route path="pl/*" element={<LegacyPolishPath />} />
        <Route element={<AppShell theme={theme} />}>
          {/* The one page answers at each old address and stays mounted while the address
              follows the section in view. /contact opens at the top, where the contact links are;
              /works/<project> opens that project's popup (404 for an unknown project). */}
          <Route index element={withRouteFallback(<OnePage section="home" />)} />
          <Route path="contact" element={withRouteFallback(<OnePage section="home" />)} />
          <Route path="works" element={withRouteFallback(<OnePage section="work" />)} />
          <Route path="works/:slug" element={withRouteFallback(<OnePage section="work" />)} />
          <Route path="*" element={withRouteFallback(<NotFoundPage />)} />
        </Route>
      </Routes>
    </LocaleProvider>
  );
}
