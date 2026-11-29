// @vitest-environment node
import { mkdir, mkdtemp, writeFile, readFile, access, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { expect, it } from "vitest";
import * as pageMeta from "../src/data/pageMeta";
import { person } from "../src/data/person";
import { localizeProject, projects, siteRedirects } from "../src/data/projects";
import { messagesFor } from "../src/i18n/messages";
import { createRoutePages } from "./create-route-pages.mjs";

const shell =
  '<html lang="en"><head><title>Portfolio</title><meta name="description" content="Original"><link rel="preload" href="/fonts/questrial-latin-v19.woff2" as="font" type="font/woff2" crossorigin><script type="module" src="/assets/app.js"></script></head><body><div id="root"></div><noscript><p>\n        Tomasz Zielinski, full-stack developer.\n        <a href="mailto:someone@example.com">email</a></p></noscript></body></html>';

async function build() {
  const root = await mkdtemp(join(tmpdir(), "route-pages-"));
  const distDirectory = join(root, "dist");
  await mkdir(distDirectory);
  await writeFile(join(distDirectory, "index.html"), shell);
  await writeFile(join(distDirectory, "404.html"), shell);
  const paths = await createRoutePages({
    distDirectory, projects, localizeProject, messagesFor, pageMeta, person, siteRedirects,
  });
  const read = async (path: string) =>
    new JSDOM(await readFile(join(distDirectory, path), "utf8")).window.document;
  return { root, distDirectory, paths, read };
}

const meta = (document: Document, selector: string) =>
  document.querySelector(selector)?.getAttribute("content");

it("writes a page for every app route so direct loads are not served by the 404 fallback", async () => {
  const { root, distDirectory, paths } = await build();
  try {
    const routes = [
      "works",
      ...projects.map((project) => `works/${project.slug}`),
      "contact",
    ];
    expect(paths).toEqual(["", ...routes, "pl", ...routes.map((route) => `pl/${route}`)]);
    for (const path of paths) {
      await expect(access(join(distDirectory, path, "index.html"))).resolves.toBeUndefined();
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

it("gives each route its own title, description, canonical URL and share tags", async () => {
  const { root, read } = await build();
  try {
    const project = await read("works/xelcode/index.html");
    expect(project.title).toBe("Xelcode | Tomasz Zielinski");
    expect(meta(project, 'meta[name="description"]')).toBe(
      "Scanner-driven warehouse and manufacturing workflows integrated with Oracle JD Edwards E1.",
    );
    expect(project.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      "https://corashina.github.io/works/xelcode/",
    );
    expect(meta(project, 'meta[property="og:url"]')).toBe("https://corashina.github.io/works/xelcode/");
    expect(meta(project, 'meta[property="og:image"]')).toBe("https://corashina.github.io/og-card.png");
    expect(meta(project, 'meta[name="twitter:card"]')).toBe("summary_large_image");
    expect(project.querySelector("script")?.getAttribute("src")).toBe("/assets/app.js");
    expect(project.querySelectorAll('meta[name="description"]')).toHaveLength(1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

it("adds Person structured data to the home page only and keeps the 404 fallback out of search", async () => {
  const { root, read } = await build();
  try {
    const home = await read("index.html");
    expect(home.title).toBe(pageMeta.homeMeta("en").title);
    expect(home.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      "https://corashina.github.io/",
    );
    const data = JSON.parse(home.querySelector('script[type="application/ld+json"]')?.textContent ?? "{}");
    expect(data).toMatchObject({ "@type": "Person", name: "Tomasz Zielinski", jobTitle: "Full-stack developer" });

    const works = await read("works/index.html");
    expect(works.querySelector('script[type="application/ld+json"]')).toBeNull();

    const notFound = await read("404.html");
    expect(meta(notFound, 'meta[name="robots"]')).toBe("noindex");
    expect(notFound.querySelector('link[rel="canonical"]')).toBeNull();
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

it("writes a sitemap with every route", async () => {
  const { root, distDirectory, paths } = await build();
  try {
    const sitemap = await readFile(join(distDirectory, "sitemap.xml"), "utf8");
    const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    expect(locations).toEqual(
      paths.map((path) => `https://corashina.github.io/${path ? `${path}/` : ""}`),
    );
    expect(sitemap).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    expect(sitemap).toContain(
      "<loc>https://corashina.github.io/pl/works/</loc>" +
        '<xhtml:link rel="alternate" hreflang="en" href="https://corashina.github.io/works/"/>' +
        '<xhtml:link rel="alternate" hreflang="pl" href="https://corashina.github.io/pl/works/"/>',
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

it("writes Polish twins with their own language, text and alternates", async () => {
  const { root, read } = await build();
  try {
    const english = await read("works/xelcode/index.html");
    const polish = await read("pl/works/xelcode/index.html");
    const alternates = (document: Document) =>
      Object.fromEntries(
        [...document.querySelectorAll('link[rel="alternate"][hreflang]')].map((link) => [
          link.getAttribute("hreflang"),
          link.getAttribute("href"),
        ]),
      );
    const expected = {
      en: "https://corashina.github.io/works/xelcode/",
      pl: "https://corashina.github.io/pl/works/xelcode/",
      "x-default": "https://corashina.github.io/works/xelcode/",
    };

    expect(english.documentElement.lang).toBe("en");
    expect(polish.documentElement.lang).toBe("pl");
    expect(alternates(english)).toEqual(expected);
    expect(alternates(polish)).toEqual(expected);
    expect(polish.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(expected.pl);
    expect(meta(polish, 'meta[name="description"]')).toBe(
      "Procesy magazynowe i produkcyjne obsługiwane skanerami, zintegrowane z Oracle JD Edwards E1.",
    );
    expect(meta(polish, 'meta[property="og:locale"]')).toBe("pl_PL");
    expect(meta(polish, 'meta[property="og:locale:alternate"]')).toBe("en_US");
    expect(meta(english, 'meta[property="og:locale"]')).toBe("en_US");
    expect(meta(polish, 'meta[property="og:image:alt"]')).toBe(
      "Tomasz Zieliński, programista full-stack: React, TypeScript, .NET",
    );

    const polishHome = await read("pl/index.html");
    expect(polishHome.title).toBe(pageMeta.homeMeta("pl").title);
    expect(polishHome.querySelector("noscript p")?.textContent).toContain("programista full-stack");
    expect(polishHome.querySelector('link[rel="preload"][href="/fonts/questrial-latin-ext-v19.woff2"]')).not.toBeNull();
    expect(english.querySelector('link[href*="latin-ext"]')).toBeNull();
    const data = JSON.parse(polishHome.querySelector('script[type="application/ld+json"]')?.textContent ?? "{}");
    expect(data).toMatchObject({ "@type": "Person", jobTitle: "Programista full-stack" });

    expect((await read("pl/works/index.html")).title).toBe("Projekty | Tomasz Zieliński");
    expect((await read("pl/contact/index.html")).title).toBe("Kontakt | Tomasz Zieliński");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

it("forwards renamed and removed URLs in both languages and keeps them out of the sitemap", async () => {
  const { root, distDirectory, paths, read } = await build();
  try {
    const english = await read("works/the-long-slop/index.html");
    expect(meta(english, 'meta[http-equiv="refresh"]')).toBe("0; url=/works/the-long-drive/");
    expect(english.querySelector('link[rel="canonical"]')?.getAttribute("href"))
      .toBe("https://corashina.github.io/works/the-long-drive/");
    expect(meta(english, 'meta[name="robots"]')).toBe("noindex");
    const polish = await read("pl/works/the-long-slop/index.html");
    expect(meta(polish, 'meta[http-equiv="refresh"]')).toBe("0; url=/pl/works/the-long-drive/");
    expect(paths).not.toContain("works/the-long-slop");
    const removed = await read("pl/works/civio/index.html");
    expect(meta(removed, 'meta[http-equiv="refresh"]')).toBe("0; url=/pl/works/");
    const article = await read("blog/building-document-ai-pdf-to-json/index.html");
    expect(meta(article, 'meta[http-equiv="refresh"]')).toBe("0; url=/works/");
    const articles = await read("pl/blog/index.html");
    expect(meta(articles, 'meta[http-equiv="refresh"]')).toBe("0; url=/pl/works/");
    const sitemap = await readFile(join(distDirectory, "sitemap.xml"), "utf8");
    expect(sitemap).not.toContain("the-long-slop");
    expect(sitemap).not.toContain("/blog");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
