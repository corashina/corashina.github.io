import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

vi.mock("../components/BackgroundCanvas", () => ({ BackgroundCanvas: () => null }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

const browserLanguages = (...languages: string[]) =>
  vi.spyOn(window.navigator, "languages", "get").mockReturnValue(languages);

let currentPath = "";
function PathProbe(): null {
  const { pathname } = useLocation();
  currentPath = pathname;
  return null;
}

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <PathProbe />
    </MemoryRouter>,
  );

describe("language picked from the browser", () => {
  it.each([
    ["/", "Tomasz Zieliński"],
    ["/works", "Projekty"],
    ["/contact", "Kontakt"],
    ["/missing", "404"],
    ["/works/missing-project", "404"],
  ])("shows %s in Polish to a Polish browser at the same URL", async (path, heading) => {
    browserLanguages("pl-PL", "pl", "en-US");
    renderAt(path);
    expect(await screen.findByRole("heading", { level: 1, name: heading })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("pl");
    expect(currentPath).toBe(path);
  });

  it("shows English to an English browser", async () => {
    browserLanguages("en-GB", "en");
    renderAt("/works");
    expect(await screen.findByRole("heading", { level: 1, name: "Work" })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");
  });

  it("shows English to a browser in neither language", async () => {
    browserLanguages("de-DE");
    renderAt("/contact");
    expect(await screen.findByRole("heading", { level: 1, name: "Contact" })).toBeInTheDocument();
  });

  it("follows the visitor's saved pick over the browser", async () => {
    browserLanguages("pl-PL");
    window.localStorage.setItem("locale", "en");
    renderAt("/contact");
    expect(await screen.findByRole("heading", { level: 1, name: "Contact" })).toBeInTheDocument();
  });

  it("keeps navigation and project links on the same URLs in Polish", async () => {
    browserLanguages("pl-PL");
    renderAt("/works");
    await screen.findByRole("heading", { level: 1, name: "Projekty" });
    const navigation = screen.getByRole("navigation", { name: "Główna nawigacja" });
    const menu = within(navigation).getAllByRole("listitem").map((item) => within(item).getByRole("link"));
    expect(menu.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Start", "/"],
      ["Projekty", "/works"],
      ["Kontakt", "/contact"],
    ]);
    expect(screen.getByRole("link", { name: "Xelcode" })).toHaveAttribute("href", "/works/xelcode");
    expect(screen.getByRole("heading", { name: "komercyjne" })).toBeInTheDocument();
  });

  it("renders a Polish project page with a Polish title", async () => {
    browserLanguages("pl-PL");
    renderAt("/works/xelcode");
    expect(
      await screen.findByText(
        "Procesy magazynowe i produkcyjne obsługiwane skanerami, zintegrowane z Oracle JD Edwards E1.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Opis produktu →" })).toBeInTheDocument();
    expect(document.title).toBe("Xelcode | Tomasz Zieliński");
  });

  it.each([
    ["en-US", "/tomasz_zielinski.pdf"],
    ["pl-PL", "/tomasz_zielinski_pl.pdf"],
  ])("links the CV in the page language for a %s browser", async (language, href) => {
    browserLanguages(language);
    renderAt("/contact");
    expect(await screen.findByRole("link", { name: "cv" })).toHaveAttribute("href", href);
  });
});

describe("language switch", () => {
  it("switches the page in place, keeps the URL and remembers the pick", async () => {
    const user = userEvent.setup();
    browserLanguages("en-US");
    renderAt("/works/xelcode");
    await screen.findByRole("heading", { name: "Xelcode" });

    const toPolish = screen.getByRole("button", { name: "Polska wersja" });
    expect(toPolish).toHaveTextContent("PL");
    await user.click(toPolish);

    expect(await screen.findByText(/Procesy magazynowe/)).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("pl");
    expect(currentPath).toBe("/works/xelcode");
    expect(window.localStorage.getItem("locale")).toBe("pl");

    await user.click(screen.getByRole("button", { name: "English version" }));
    expect(await screen.findByText(/Scanner-driven warehouse/)).toBeInTheDocument();
    expect(window.localStorage.getItem("locale")).toBe("en");
  });
});

describe("old /pl links", () => {
  it.each([
    ["/pl", "/", "Tomasz Zieliński"],
    ["/pl/works", "/works", "Projekty"],
    ["/pl/contact", "/contact", "Kontakt"],
  ])("opens %s in Polish at %s", async (oldPath, path, heading) => {
    browserLanguages("en-US");
    renderAt(oldPath);
    expect(await screen.findByRole("heading", { level: 1, name: heading })).toBeInTheDocument();
    expect(currentPath).toBe(path);
    expect(window.localStorage.getItem("locale")).toBe("pl");
  });
});
