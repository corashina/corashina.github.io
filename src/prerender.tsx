// Build-time entry (vite build --ssr): renders a page's HTML so the text shows
// before the script loads. scripts/prerender-pages.mjs writes it into dist.
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { App } from "./app/App";
import type { Locale } from "./i18n/locales";
import type { Theme } from "./theme/theme";

export function renderPage(url: string, locale: Locale, theme: Theme): string {
  return renderToString(
    <StaticRouter location={url}>
      <App locale={locale} theme={theme} />
    </StaticRouter>,
  );
}
