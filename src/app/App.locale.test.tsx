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
    ["/", "Tomasz Zieliński", 1],
    ["/works", "Projekty", 2],
    ["/contact", "O mnie", 2],
    ["/missing", "404", 1],
    ["/works/missing-project", "404", 1],
  ])("shows %s in Polish to a Polish browser at the same URL", async (path, heading, level) => {
    browserLanguages("pl-PL", "pl", "en-US");
    renderAt(path);
    expect(await screen.findByRole("heading", { level, name: heading })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("pl");
    expect(currentPath).toBe(path);
  });

  it("shows English to an English browser", async () => {
    browserLanguages("en-GB", "en");
    renderAt("/works");
    expect(await screen.findByRole("heading", { level: 2, name: "Work" })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");
  });

  it("shows English to a browser in neither language", async () => {
    browserLanguages("de-DE");
    renderAt("/");
    expect(await screen.findByRole("heading", { level: 2, name: "About me" })).toBeInTheDocument();
  });

  it("follows the visitor's saved pick over the browser", async () => {
    browserLanguages("pl-PL");
    window.localStorage.setItem("locale", "en");
    renderAt("/");
    expect(await screen.findByRole("heading", { level: 2, name: "About me" })).toBeInTheDocument();
  });

  it("keeps the name and project links on the same URLs in Polish", async () => {
    browserLanguages("pl-PL");
    renderAt("/works");
    await screen.findByRole("heading", { level: 2, name: "Projekty" });
    const navigation = screen.getByRole("navigation", { name: "Główna nawigacja" });
    expect(within(navigation).getByRole("link", { name: "Tomasz Zieliński" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: /^Xelcode/ })).toHaveAttribute("href", "/works/xelcode");
    expect(screen.getByRole("heading", { name: "komercyjne" })).toBeInTheDocument();
  });

  it("shows a project's popup in Polish", async () => {
    browserLanguages("pl-PL");
    renderAt("/works/xelcode");
    const dialog = await screen.findByRole("dialog", { hidden: true });
    expect(
      within(dialog).getByText(
        "Procesy magazynowe i produkcyjne obsługiwane skanerami, zintegrowane z Oracle JD Edwards E1.",
      ),
    ).toBeInTheDocument();
    expect(document.title).toBe("Tomasz Zieliński");
  });

  it.each([
    ["en-US", "/tomasz_zielinski.pdf"],
    ["pl-PL", "/tomasz_zielinski_pl.pdf"],
  ])("links the CV in the page language for a %s browser", async (language, href) => {
    browserLanguages(language);
    renderAt("/");
    expect(await screen.findByRole("link", { name: "CV" })).toHaveAttribute("href", href);
  });
});

describe("language switch", () => {
  it("switches the page in place, keeps the URL and remembers the pick", async () => {
    const user = userEvent.setup();
    browserLanguages("en-US");
    renderAt("/works/xelcode");
    await screen.findByRole("dialog", { hidden: true });

    const toPolish = screen.getByRole("button", { name: "Polska wersja", hidden: true });
    expect(toPolish).toHaveTextContent("PL");
    await user.click(toPolish);

    expect(await screen.findAllByText(/Procesy magazynowe/)).not.toHaveLength(0);
    expect(document.documentElement.lang).toBe("pl");
    expect(currentPath).toBe("/works/xelcode");
    expect(window.localStorage.getItem("locale")).toBe("pl");

    await user.click(screen.getByRole("button", { name: "English version", hidden: true }));
    expect(await screen.findAllByText(/Scanner-driven warehouse/)).not.toHaveLength(0);
    expect(window.localStorage.getItem("locale")).toBe("en");
  });
});

describe("old /pl links", () => {
  it.each([
    ["/pl", "/"],
    ["/pl/works", "/works"],
    ["/pl/contact", "/contact"],
  ])("opens %s in Polish at %s", async (oldPath, path) => {
    browserLanguages("en-US");
    renderAt(oldPath);
    expect(await screen.findByRole("heading", { level: 2, name: "O mnie" })).toBeInTheDocument();
    expect(currentPath).toBe(path);
    expect(window.localStorage.getItem("locale")).toBe("pl");
  });
});
