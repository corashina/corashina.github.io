import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "../i18n/useLocale";
import { LanguageSwitch } from "./LanguageSwitch";

// jsdom has no view transitions; tests add a stand-in.
const doc = document as unknown as { startViewTransition?: (update: () => void) => unknown };

afterEach(() => {
  cleanup();
  delete doc.startViewTransition;
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const reducedMotion = (reduce: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduce, media: query }));

const renderSwitch = () =>
  render(
    <LocaleProvider locale="en">
      <LanguageSwitch />
    </LocaleProvider>,
  );

describe("language switch", () => {
  it("fades into the other language where the browser supports it", async () => {
    reducedMotion(false);
    const startViewTransition = vi.fn((update: () => void) => update());
    doc.startViewTransition = startViewTransition;
    renderSwitch();
    await userEvent.click(screen.getByRole("button"));
    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(screen.getByRole("button")).toHaveAttribute("lang", "en");
  });

  it("fades even for visitors whose system asks for reduced motion", async () => {
    reducedMotion(true);
    const startViewTransition = vi.fn((update: () => void) => update());
    doc.startViewTransition = startViewTransition;
    renderSwitch();
    await userEvent.click(screen.getByRole("button"));
    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(screen.getByRole("button")).toHaveAttribute("lang", "en");
  });

  it("switches at once where the browser has no view transitions", async () => {
    reducedMotion(false);
    renderSwitch();
    await userEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toHaveAttribute("lang", "en");
  });
});
