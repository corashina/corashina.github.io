import { StrictMode } from "react";
import { BrowserRouter } from "react-router-dom";
import { App } from "./app/App";
import { initializeAnalytics } from "./analytics/analytics";
import { mountApp } from "./app/mount";
import { normalizeTrailingSlash } from "./app/normalizeTrailingSlash";
import { readInitialLocale } from "./i18n/useLocale";
import { readInitialTheme } from "./theme/theme";
import "./styles/global.scss";
import "./slop/slop.scss";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element not found");
}

normalizeTrailingSlash(window.location, window.history);
initializeAnalytics();

mountApp(
  rootElement,
  `${readInitialLocale()}-${readInitialTheme()}`,
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
