import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** @typedef {(url: string, locale: "en" | "pl", theme: "light" | "dark") => string} RenderPage */

const LOCALES = /** @type {const} */ (["en", "pl"]);
const THEMES = /** @type {const} */ (["light", "dark"]);
const ROOT = '<div id="root"></div>';
const STYLESHEET_LINK = /<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/g;

/**
 * Writes each page's HTML into #root, once per language and theme, so the
 * text shows before the script loads. A small script in index.html picks the
 * visitor's language and theme and CSS shows that copy; the app then takes it
 * over in place (src/app/mount.tsx).
 *
 * @param {string} html
 * @param {string} url
 * @param {RenderPage} renderPage
 */
export function prerenderInto(html, url, renderPage) {
  if (!html.includes(ROOT)) throw new Error(`No empty #root to fill for ${url}`);
  const copies = LOCALES.flatMap((locale) =>
    THEMES.map(
      (theme) => `<div data-prerender="${locale}-${theme}">${renderPage(url, locale, theme)}</div>`,
    ),
  );
  return html.replace(ROOT, `<div id="root">${copies.join("")}</div>`);
}

/**
 * Puts the stylesheets into the page itself: they are small, and a separate
 * request held back the first paint.
 *
 * @param {string} html
 * @param {(href: string) => Promise<string>} readAsset
 */
export async function inlineStylesheets(html, readAsset) {
  const links = [...html.matchAll(STYLESHEET_LINK)];
  let result = html;
  for (const [tag, href] of links) {
    const css = (await readAsset(href)).replace(/<\/style/gi, "<\\/style");
    result = result.replace(tag, () => `<style>${css}</style>`);
  }
  return result;
}

/** @param {string} directory @returns {Promise<string[]>} */
async function htmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true, recursive: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
    .map((entry) => join(entry.parentPath, entry.name));
}

/**
 * @param {{
 *   distDirectory: string,
 *   paths: readonly string[],
 *   renderPage: RenderPage,
 * }} options paths are the route pages ("" for home, "works", ...)
 */
export async function prerenderPages({ distDirectory, paths, renderPage }) {
  for (const path of paths) {
    const file = join(distDirectory, path, "index.html");
    const url = `/${path ? `${path}/` : ""}`;
    await writeFile(file, prerenderInto(await readFile(file, "utf8"), url, renderPage));
  }
  const readAsset = (/** @type {string} */ href) => readFile(join(distDirectory, href), "utf8");
  for (const file of await htmlFiles(distDirectory)) {
    const html = await readFile(file, "utf8");
    const inlined = await inlineStylesheets(html, readAsset);
    if (inlined !== html) await writeFile(file, inlined);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const load = (/** @type {string} */ path) =>
    import(pathToFileURL(fileURLToPath(new URL(path, import.meta.url))).href);
  const { projects } = await load("../src/data/projects.ts");
  const { renderPage } = await load("../dist-ssr/prerender.js");
  await prerenderPages({
    distDirectory: fileURLToPath(new URL("../dist", import.meta.url)),
    paths: ["", "works", "contact", ...projects.map((/** @type {{ slug: string }} */ { slug }) => `works/${slug}`)],
    renderPage,
  });
}
