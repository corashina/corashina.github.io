/// <reference types="node" />

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const globalStyles = readFileSync(resolve("src/styles/global.scss"), "utf8");
const indexHtml = readFileSync(resolve("index.html"), "utf8");

describe("self-hosted fonts", () => {
  it("does not load fonts from a third-party stylesheet", () => {
    expect(globalStyles).not.toMatch(/fonts\.googleapis\.com/);
    expect(indexHtml).not.toMatch(/fonts\.googleapis\.com/);
  });

  it("serves every @font-face source from static/fonts", () => {
    const sources = [...globalStyles.matchAll(/url\("(\/fonts\/[^"]+\.woff2)"\)/g)].map(([, path]) => path);
    expect(sources.length).toBeGreaterThan(0);
    for (const source of sources) {
      expect(existsSync(resolve("static", source.slice(1)))).toBe(true);
    }
  });

  it("preloads the IBM Plex Sans Latin files (Polish letters too) with CORS so the preload is reused", () => {
    for (const file of ["latin1", "latin2"]) {
      const href = `/fonts/ibm-plex-sans-regular-${file}-v2.0.0.woff2`;
      expect(indexHtml).toContain(`<link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin />`);
      expect(globalStyles).toContain(`url("${href}")`);
    }
  });

  it("covers every Polish letter and the arrows the page uses", () => {
    const spans = [...globalStyles.matchAll(/unicode-range:([^;]+);/g)].flatMap(([, range]) =>
      range.split(",").map((part) => {
        const [start, end = start] = part.trim().replace("U+", "").split("-");
        return [parseInt(start, 16), parseInt(end, 16)] as const;
      }),
    );
    for (const letter of "ĄąĆćĘęŁłŃńÓóŚśŹźŻż→↓–’©") {
      const code = letter.codePointAt(0) ?? 0;
      expect(spans.some(([start, end]) => code >= start && code <= end)).toBe(true);
    }
  });
});
