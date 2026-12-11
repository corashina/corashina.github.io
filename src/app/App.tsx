import { lazy, Suspense, type JSX } from "react";
import { Route, Routes } from "react-router-dom";
import { AppShell, InitialRouteContent } from "../components/AppShell";

const OnePage = lazy(() =>
  import("../pages/OnePage").then(({ OnePage }) => ({ default: OnePage })),
);
const NotFoundPage = lazy(() =>
  import("../pages/NotFoundPage").then(({ NotFoundPage }) => ({ default: NotFoundPage })),
);

const withRouteFallback = (page: JSX.Element): JSX.Element => (
  <Suspense fallback={<span aria-hidden="true" />}>
    <InitialRouteContent>{page}</InitialRouteContent>
  </Suspense>
);

// Mounted at the root (English) and again under /pl (Polish). Pages read the
// language from the URL, so they do not need to know which mount they are under.
const pageRoutes = (
  <>
    {/* TEST: one-page layout. One route, so the page stays mounted while the address follows
        the section in view: /, /works, /contact and /works/<project> (that project's popup). */}
    <Route path=":section?/:slug?" element={withRouteFallback(<OnePage />)} />
    <Route path="*" element={withRouteFallback(<NotFoundPage />)} />
  </>
);

export function App(): JSX.Element {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="pl">{pageRoutes}</Route>
        {pageRoutes}
      </Route>
    </Routes>
  );
}
