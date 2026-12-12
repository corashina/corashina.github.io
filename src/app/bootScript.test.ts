/// <reference types="node" />

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { pickLocale } from "../i18n/locales";

// index.html picks the language and theme before the page paints, so the
// right prerendered copy shows. It must choose exactly what the app chooses.
const indexHtml = readFileSync(resolve("index.html"), "utf8");
const bootScript = /<body>\s*<script>([\s\S]*?)<\/script>/.exec(indexHtml)?.[1] ?? "";

type BootCase = {
  saved: { locale?: string; theme?: string };
  languages: string[];
  prefersLight: boolean;
};

const runBootScript = (options: BootCase): { lang: string; theme: string } => {
  localStorage.clear();
  for (const [key, value] of Object.entries(options.saved)) {
    if (value !== undefined) localStorage.setItem(key, value);
  }
  vi.spyOn(navigator, "languages", "get").mockReturnValue(options.languages);
  vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: options.prefersLight }));
  new Function(bootScript)();
  return { lang: document.documentElement.lang, theme: document.body.className };
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  document.body.className = "";
});

describe("index.html boot script", () => {
  it("is present at the start of the body", () => {
    expect(bootScript).toContain("documentElement.lang");
  });

  it.each<BootCase>([
    { saved: {}, languages: ["pl-PL", "en"], prefersLight: true },
    { saved: {}, languages: ["de-DE", "en-GB"], prefersLight: false },
    { saved: {}, languages: ["de-DE"], prefersLight: false },
    { saved: { locale: "pl", theme: "dark" }, languages: ["en-US"], prefersLight: true },
    { saved: { locale: "fr", theme: "blue" }, languages: ["PL"], prefersLight: true },
  ])("matches the app's language and theme for %o", (options) => {
    const { lang, theme } = runBootScript(options);
    const { saved } = options;
    expect(lang).toBe(pickLocale(saved.locale ?? null, options.languages));
    const savedTheme = saved.theme === "light" || saved.theme === "dark" ? saved.theme : null;
    expect(theme).toBe(savedTheme ?? (options.prefersLight ? "light" : "dark"));
  });
});
