import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { App } from "./App";

const sceneMocks = vi.hoisted(() => ({
  createBackgroundSceneInSteps: vi.fn(),
}));

vi.mock("../three/backgroundScene", () => ({
  createBackgroundSceneInSteps: sceneMocks.createBackgroundSceneInSteps,
  normalizePointer: vi.fn(),
  normalizePointerSpeed: vi.fn(),
}));

beforeEach(() => {
  sceneMocks.createBackgroundSceneInSteps.mockReset();
  localStorage.clear();
  document.body.className = "";
  document.body.style.colorScheme = "";
  vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: false }));
  vi.stubGlobal("WebGLRenderingContext", class WebGLRenderingContextStub {});
  vi.stubGlobal(
    "requestIdleCallback",
    vi.fn(() => 41),
  );
  vi.stubGlobal("cancelIdleCallback", vi.fn());
  vi.stubGlobal(
    "ResizeObserver",
    class ResizeObserverStub {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class IntersectionObserverStub {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
      takeRecords(): IntersectionObserverEntry[] {
        return [];
      }
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("renders the page in the first commit and only then schedules the background scene", async () => {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <App />
    </MemoryRouter>,
  );
  await act(async () => {});

  // The page is part of the main bundle, so the footer never moves down later.
  expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  expect(screen.getByRole("main")).not.toBeEmptyDOMElement();
  expect(requestIdleCallback).toHaveBeenCalledOnce();
  expect(sceneMocks.createBackgroundSceneInSteps).not.toHaveBeenCalled();
});

it("opens in the language it is given", async () => {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <App locale="pl" />
    </MemoryRouter>,
  );
  await act(async () => {});

  expect(screen.getByRole("heading", { level: 2, name: "O mnie" })).toBeInTheDocument();
});
