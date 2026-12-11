import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

/**
 * @typedef {"en" | "pl"} Locale
 * @typedef {{ title: string, description: string }} PageMeta
 * @typedef {{
 *   path: string,
 *   title: string,
 *   description: string,
 *   type?: string,
 *   person?: boolean,
 * }} RoutePage
 */

/** Polish pages used to live under /pl; old links still point there. */
const polishPath = (/** @type {string} */ path) => (path ? `pl/${path}` : "pl");

/**
 * Writes one HTML file per route so that GitHub Pages answers direct loads with
 * HTTP 200 (instead of the SPA 404 fallback) and link unfurlers (LinkedIn,
 * Slack, Teams) read a route-specific title, description and share image.
 * Every page has one URL; the app shows it in Polish or English depending on
 * the visitor's browser, so the static HTML that crawlers read is English.
 *
 * @param {{
 *   distDirectory: string,
 *   projects: readonly { slug: string }[],
 *   messagesFor: (locale: Locale) => { meta: { shareImageAlt: string } },
 *   pageMeta: {
 *     siteUrl: string,
 *     siteName: string,
 *     TAB_TITLE: string,
 *     shareImage: { path: string, width: number, height: number, alt: string },
 *     ogLocales: Record<Locale, string>,
 *     getPageMeta: (pathname: string, projects: any) => PageMeta,
 *   },
 *   person: Record<string, unknown>,
 *   siteRedirects?: Readonly<Record<string, string>>,
 * }} options
 */
export async function createRoutePages({
  distDirectory,
  projects,
  messagesFor,
  pageMeta,
  person,
  siteRedirects = {},
}) {
  const shell = await readFile(join(distDirectory, "index.html"), "utf8");
  const messages = messagesFor("en");

  const page = (/** @type {string} */ path, /** @type {Partial<RoutePage>} */ extra = {}) => ({
    path,
    ...pageMeta.getPageMeta(`/${path}`, projects),
    ...extra,
  });
  /** @type {RoutePage[]} */
  const pages = [
    page("", { type: "profile", person: true }),
    page("works"),
    ...projects.map(({ slug }) => page(`works/${slug}`)),
    page("contact"),
  ];

  for (const page of pages) {
    const pagePerson = page.person ? person : undefined;
    const html = renderPage(shell, page, pageMeta, messages, pagePerson);
    await writePage(distDirectory, page.path, html);
  }

  // The SPA fallback stays the shell for unknown URLs, but must not be indexed.
  const notFound = new JSDOM(shell);
  const notFoundMeta = pageMeta.getPageMeta("/__not-found__", projects);
  notFound.window.document.title = notFoundMeta.title;
  setMeta(notFound.window.document, "name", "robots", "noindex");
  await writeFile(join(distDirectory, "404.html"), notFound.serialize());
  notFound.window.close();

  // Old URLs keep working: each forwards to its replacement. Old /pl links also
  // switch the visitor to Polish.
  const forwards = [
    ...Object.entries(siteRedirects),
    ...pages.map(({ path }) => [path, path]),
  ];
  for (const [oldPath, newPath] of forwards) {
    const target = `/${newPath ? `${newPath}/` : ""}`;
    if (oldPath !== newPath) {
      await writePage(distDirectory, oldPath, renderRedirect(target, pageMeta.siteUrl));
    }
    await writePage(distDirectory, polishPath(oldPath), renderRedirect(target, pageMeta.siteUrl, "pl"));
  }

  await writeFile(join(distDirectory, "sitemap.xml"), renderSitemap(pages, pageMeta.siteUrl));
  return pages.map((page) => page.path);
}

/** @param {string} distDirectory @param {string} path @param {string} html */
async function writePage(distDirectory, path, html) {
  await mkdir(join(distDirectory, path), { recursive: true });
  await writeFile(join(distDirectory, path, "index.html"), html);
}

/**
 * @param {string} target
 * @param {string} siteUrl
 * @param {Locale} [locale] the language to save for the visitor before forwarding
 */
function renderRedirect(target, siteUrl, locale) {
  const script = locale
    ? `
    <script>try{localStorage.setItem("locale",${JSON.stringify(locale)})}catch(e){}location.replace(${JSON.stringify(target)}+location.search+location.hash)</script>`
    : "";
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="robots" content="noindex">
    <link rel="canonical" href="${siteUrl}${target}">${script}
    <meta http-equiv="refresh" content="0; url=${target}">
    <title>Moved</title>
  </head>
  <body><a href="${target}">${siteUrl}${target}</a></body>
</html>
`;
}

/**
 * @param {string} shell
 * @param {RoutePage} page
 * @param {{ siteUrl: string, siteName: string, TAB_TITLE: string, shareImage: { path: string, width: number, height: number }, ogLocales: Record<Locale, string> }} site
 * @param {{ meta: { shareImageAlt: string } }} messages
 * @param {Record<string, unknown> | undefined} person
 */
function renderPage(shell, page, site, messages, person) {
  const dom = new JSDOM(shell);
  const document = dom.window.document;
  const url = canonicalUrl(site.siteUrl, page.path);
  const image = site.siteUrl + site.shareImage.path;

  // The tab shows only the name; link previews (og:title) keep the page title.
  document.title = site.TAB_TITLE;
  setMeta(document, "name", "description", page.description);
  setLink(document, "canonical", url);

  setMeta(document, "property", "og:type", page.type ?? "website");
  setMeta(document, "property", "og:site_name", site.siteName);
  setMeta(document, "property", "og:locale", site.ogLocales.en);
  setMeta(document, "property", "og:title", page.title);
  setMeta(document, "property", "og:description", page.description);
  setMeta(document, "property", "og:url", url);
  setMeta(document, "property", "og:image", image);
  setMeta(document, "property", "og:image:width", String(site.shareImage.width));
  setMeta(document, "property", "og:image:height", String(site.shareImage.height));
  setMeta(document, "property", "og:image:alt", messages.meta.shareImageAlt);
  setMeta(document, "name", "twitter:card", "summary_large_image");
  setMeta(document, "name", "twitter:title", page.title);
  setMeta(document, "name", "twitter:description", page.description);
  setMeta(document, "name", "twitter:image", image);

  if (person) {
    const script = document.createElement("script");
    script.setAttribute("type", "application/ld+json");
    script.textContent = JSON.stringify(person).replace(/</g, "\\u003c");
    document.head.append(script);
  }

  const html = dom.serialize();
  dom.window.close();
  return html;
}

/**
 * @param {Document} document
 * @param {"canonical"} rel
 * @param {string} href
 */
function setLink(document, rel, href) {
  let element = document.head.querySelector(`link[rel="${rel}"]`);
  if (!element) {
    element = document.createElement("link");
    element.setAttribute("rel", rel);
    document.head.append(element);
  }
  element.setAttribute("href", href);
}

/**
 * @param {Document} document
 * @param {"name" | "property"} attribute
 * @param {string} key
 * @param {string} content
 */
function setMeta(document, attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.append(element);
  }
  element.setAttribute("content", content);
}

/** @param {string} siteUrl @param {string} path */
const canonicalUrl = (siteUrl, path) => `${siteUrl}/${path ? `${path}/` : ""}`;

/** @param {string} value */
const escapeXml = (value) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** @param {RoutePage[]} pages @param {string} siteUrl */
function renderSitemap(pages, siteUrl) {
  const entries = pages.map((page) => `  <url><loc>${escapeXml(canonicalUrl(siteUrl, page.path))}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const load = (/** @type {string} */ path) =>
    import(pathToFileURL(fileURLToPath(new URL(path, import.meta.url))).href);
  const { projects, siteRedirects } = await load("../src/data/projects.ts");
  const pageMeta = await load("../src/data/pageMeta.ts");
  const { messagesFor } = await load("../src/i18n/messages.ts");
  const { person } = await load("../src/data/person.ts");
  await createRoutePages({
    messagesFor,
    distDirectory: fileURLToPath(new URL("../dist", import.meta.url)),
    projects,
    pageMeta,
    person,
    siteRedirects,
  });
}
