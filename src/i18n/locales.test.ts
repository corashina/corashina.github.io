import { describe, expect, it } from "vitest";
import { otherLocale, pickLocale, stripPolishPrefix } from "./locales";

describe("pickLocale", () => {
  it.each([
    [["pl-PL", "pl", "en-US"], "pl"],
    [["pl"], "pl"],
    [["PL-pl"], "pl"],
    [["en-GB", "pl-PL"], "en"],
    [["de-DE", "pl-PL", "en"], "pl"],
    [["de-DE", "en-US"], "en"],
    [["de-DE"], "en"],
    [[], "en"],
  ] as const)("reads the browser languages %j as %s", (languages, locale) => {
    expect(pickLocale(null, languages)).toBe(locale);
  });

  it("prefers the visitor's own pick over the browser", () => {
    expect(pickLocale("en", ["pl-PL"])).toBe("en");
    expect(pickLocale("pl", ["en-US"])).toBe("pl");
  });

  it("ignores a saved value that is not a language of the site", () => {
    expect(pickLocale("de", ["pl-PL"])).toBe("pl");
  });
});

describe("old Polish paths", () => {
  it.each([
    ["/pl", "/"],
    ["/pl/", "/"],
    ["/pl/works", "/works"],
    ["/pl/works/xelcode", "/works/xelcode"],
    ["/works", "/works"],
    ["/plus", "/plus"],
  ])("maps %s to %s", (path, stripped) => {
    expect(stripPolishPrefix(path)).toBe(stripped);
  });
});

it("names the other locale", () => {
  expect(otherLocale("en")).toBe("pl");
  expect(otherLocale("pl")).toBe("en");
});
