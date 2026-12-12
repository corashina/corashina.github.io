import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { inlineStylesheets, prerenderInto, prerenderPages } from "./prerender-pages.mjs";

const shell = (body = '<div id="root"></div>') =>
  `<html><head><link rel="stylesheet" crossorigin href="/assets/index-abc.css"></head><body>${body}</body></html>`;

const fakeRender = (url: string, locale: string, theme: string) => `<p>${url} ${locale} ${theme}</p>`;

it("writes one copy of the page per language and theme into #root", () => {
  const html = prerenderInto(shell(), "/works/", fakeRender);

  expect(html).toContain(
    '<div id="root">' +
      '<div data-prerender="en-light"><p>/works/ en light</p></div>' +
      '<div data-prerender="en-dark"><p>/works/ en dark</p></div>' +
      '<div data-prerender="pl-light"><p>/works/ pl light</p></div>' +
      '<div data-prerender="pl-dark"><p>/works/ pl dark</p></div>' +
      "</div>",
  );
});

it("refuses a page whose #root is missing or already filled", () => {
  expect(() => prerenderInto(shell('<div id="root"><p>x</p></div>'), "/", fakeRender)).toThrow(/#root/);
});

it("puts linked stylesheets into the page", async () => {
  const html = await inlineStylesheets(shell(), async (href) => {
    expect(href).toBe("/assets/index-abc.css");
    return "body{color:red}";
  });

  expect(html).toContain("<style>body{color:red}</style>");
  expect(html).not.toContain('rel="stylesheet"');
});

it("keeps CSS from closing the style element early", async () => {
  const html = await inlineStylesheets(shell(), async () => 'a::after{content:"</style>"}');
  expect(html).toContain('<style>a::after{content:"<\\/style>"}</style>');
});

it("fills the route pages and inlines CSS everywhere, leaving the 404 page empty", async () => {
  const directory = await mkdtemp(join(tmpdir(), "portfolio-"));
  try {
    await mkdir(join(directory, "assets"));
    await mkdir(join(directory, "works"));
    await writeFile(join(directory, "assets", "index-abc.css"), "main{margin:0}");
    await writeFile(join(directory, "index.html"), shell());
    await writeFile(join(directory, "works", "index.html"), shell());
    await writeFile(join(directory, "404.html"), shell());

    await prerenderPages({ distDirectory: directory, paths: ["", "works"], renderPage: fakeRender });

    const home = await readFile(join(directory, "index.html"), "utf8");
    const works = await readFile(join(directory, "works", "index.html"), "utf8");
    const notFound = await readFile(join(directory, "404.html"), "utf8");
    expect(home).toContain("<p>/ en dark</p>");
    expect(works).toContain("<p>/works/ pl light</p>");
    expect(notFound).toContain('<div id="root"></div>');
    for (const page of [home, works, notFound]) {
      expect(page).toContain("<style>main{margin:0}</style>");
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
