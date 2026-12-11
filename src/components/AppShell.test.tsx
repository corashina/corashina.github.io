import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MemoryRouter,
  useNavigate,
  type NavigateFunction,
} from "react-router-dom";
import { App } from "../app/App";
import styles from "../styles/layout.module.scss";

const sceneMocks = vi.hoisted(() => ({
  createBackgroundScene: vi.fn(),
}));

const waitForPageHeading = async (name: string) => {
  let heading = screen.queryByRole("heading", { name });
  for (let attempt = 0; !heading && attempt < 10; attempt += 1) {
    await act(async () => {
      await Promise.resolve();
    });
    heading = screen.queryByRole("heading", { name });
  }
  expect(heading).toBeInTheDocument();
};

vi.mock("../three/backgroundScene", () => ({
  createBackgroundScene: sceneMocks.createBackgroundScene,
  normalizePointer: vi.fn(),
  normalizePointerSpeed: vi.fn(),
}));

let idleCallback: IdleRequestCallback;

async function flushBackgroundIdle(): Promise<void> {
  await act(async () => {
    idleCallback({
      didTimeout: false,
      timeRemaining: () => 20,
    });
    await Promise.resolve();
  });
}

describe("AppShell", () => {
  beforeEach(() => {
    sceneMocks.createBackgroundScene.mockReset();
    sceneMocks.createBackgroundScene.mockReturnValue({
      start: vi.fn(),
      stop: vi.fn(),
      resize: vi.fn(),
      setPointer: vi.fn(),
      setTheme: vi.fn(),
      setContentFocus: vi.fn(),
      renderStatic: vi.fn(),
      dispose: vi.fn(),
    });
    localStorage.clear();
    document.body.className = "";
    document.body.style.colorScheme = "";
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: false }));
    vi.stubGlobal("WebGLRenderingContext", class WebGLRenderingContextStub {});
    vi.stubGlobal(
      "requestIdleCallback",
      vi.fn((callback: IdleRequestCallback) => {
        idleCallback = callback;
        return 41;
      }),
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
  });

  afterEach(() => {
    cleanup();
    window.history.replaceState(null, "", window.location.href);
    if (vi.isFakeTimers()) {
      vi.runOnlyPendingTimers();
      vi.useRealTimers();
    }
    vi.unstubAllGlobals();
  });

  it("renders the top bar with the name, contact icons and controls", async () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>,
    );
    await screen.findByRole("heading", { level: 2, name: "About me" });

    const navigation = screen.getByRole("navigation", {
      name: "Primary navigation",
    });
    const canvas = screen.getByTestId("background-canvas");
    expect(canvas.compareDocumentPosition(navigation)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(within(navigation).getByRole("link", { name: "Tomasz Zielinski" })).toHaveAttribute("href", "/");
    const links = within(navigation).getByRole("list", { name: "Contact links" });
    expect(
      within(links).getAllByRole("link").map((link) => [link.getAttribute("aria-label"), link.getAttribute("href")]),
    ).toEqual([
      ["corashina@gmail.com", "mailto:corashina@gmail.com"],
      ["CV", "/tomasz_zielinski.pdf"],
      ["GitHub", "https://github.com/corashina"],
      ["LinkedIn", "https://www.linkedin.com/in/corashina/"],
    ]);
    expect(screen.queryByRole("link", { name: /stack overflow|stack exchange/i })).toBeNull();
    expect(within(navigation).getByRole("button", { name: "Polska wersja" })).toHaveTextContent("PL");
    expect(
      screen.getByText(`Copyright © ${new Date().getFullYear()} Tomasz Zielinski`),
    ).toBeInTheDocument();
  });

  it("keeps the one page mounted while the address moves between sections", async () => {
    let navigate: NavigateFunction | undefined;

    function RouterHarness() {
      navigate = useNavigate();
      return <App />;
    }

    const { container } = render(
      <MemoryRouter initialEntries={["/"]}>
        <RouterHarness />
      </MemoryRouter>,
    );
    await screen.findByRole("heading", { level: 2, name: "About me" });

    await act(async () => navigate?.("/works", { replace: true }));
    await act(async () => navigate?.("/contact", { replace: true }));

    expect(container.querySelectorAll("main")).toHaveLength(1);
    expect(screen.getByRole("main")).not.toHaveClass(styles.forwardExitActive);
  });

  it("starts dark when the system prefers dark and cycles light, dark, blue", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>,
    );

    expect(document.body).toHaveClass("dark");
    expect(document.body.style.colorScheme).toBe("dark");
    const themeButton = screen.getByRole("button", { name: "Switch to blue theme" });

    await user.click(themeButton);
    await flushBackgroundIdle();

    expect(document.body).toHaveClass("blue");
    expect(document.body).not.toHaveClass("dark");
    const controller = sceneMocks.createBackgroundScene.mock.results[0]?.value;
    expect(controller.setTheme).toHaveBeenLastCalledWith(
      expect.objectContaining({ background: "#050810" }),
    );
    expect(localStorage.getItem("theme")).toBe("blue");
    expect(themeButton).toHaveAccessibleName("Switch to light theme");

    await user.click(themeButton);

    expect(document.body).toHaveClass("light");
    expect(document.body.style.colorScheme).toBe("light");
    expect(controller.setTheme).toHaveBeenLastCalledWith(
      expect.objectContaining({ background: "#ffffff" }),
    );
    expect(localStorage.getItem("theme")).toBe("light");
    expect(themeButton).toHaveAccessibleName("Switch to dark theme");
  });

  it("starts light when the system prefers light", () => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>,
    );

    expect(document.body).toHaveClass("light");
    expect(document.body.style.colorScheme).toBe("light");
  });

  it("keeps a saved pick over the system setting", () => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));
    localStorage.setItem("theme", "blue");
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>,
    );

    expect(document.body).toHaveClass("blue");
  });

  it("slides between the one page and the 404 page, hiding the outgoing main", async () => {
    let navigate: NavigateFunction | undefined;

    function RouterHarness() {
      navigate = useNavigate();
      return <App />;
    }

    const { container } = render(
      <MemoryRouter initialEntries={["/"]}>
        <RouterHarness />
      </MemoryRouter>,
    );
    await screen.findByRole("heading", { level: 2, name: "About me" });
    vi.useFakeTimers();
    act(() => vi.advanceTimersByTime(500));

    await act(async () => navigate?.("/missing"));
    await waitForPageHeading("404");

    let mains = [...container.querySelectorAll("main")];
    expect(mains).toHaveLength(2);
    const pageExit = mains.find((main) => main.textContent?.includes("About me"));
    const notFoundEnter = mains.find((main) => main.textContent?.includes("404"));
    expect(pageExit).toHaveAttribute("aria-hidden", "true");
    expect(pageExit).toHaveAttribute("inert");
    expect(pageExit).toHaveClass(styles.forwardExit, styles.forwardExitActive);
    expect(notFoundEnter).not.toHaveAttribute("aria-hidden");
    expect(notFoundEnter).toHaveClass(styles.forwardEnter, styles.forwardEnterActive);

    act(() => vi.advanceTimersByTime(500));
    expect(container.querySelectorAll("main")).toHaveLength(1);

    await act(async () => navigate?.(-1));
    await waitForPageHeading("About me");

    mains = [...container.querySelectorAll("main")];
    expect(mains).toHaveLength(2);
    const notFoundExit = mains.find((main) => main.textContent?.includes("404"));
    const pageEnterBack = mains.find((main) => main.textContent?.includes("About me"));
    expect(notFoundExit).toHaveClass(styles.backwardExit, styles.backwardExitActive);
    expect(pageEnterBack).toHaveClass(styles.backwardEnter, styles.backwardEnterActive);

    act(() => vi.advanceTimersByTime(500));
    expect(container.querySelectorAll("main")).toHaveLength(1);
    expect(screen.queryByRole("heading", { name: "404" })).not.toBeInTheDocument();
  });

  it("restores accessibility when a route re-enters before its PUSH exit settles", async () => {
    let navigate: NavigateFunction | undefined;

    function RouterHarness() {
      navigate = useNavigate();
      return <App />;
    }

    const { container } = render(
      <MemoryRouter initialEntries={["/"]}>
        <RouterHarness />
      </MemoryRouter>,
    );
    await screen.findByRole("heading", { level: 2, name: "About me" });
    vi.useFakeTimers();
    act(() => vi.advanceTimersByTime(500));

    await act(async () => navigate?.("/works"));
    await waitForPageHeading("Work");
    await act(async () => navigate?.(-1));
    await waitForPageHeading("Tomasz Zielinski");

    let restoredHome = [...container.querySelectorAll("main")].find((main) =>
      main.textContent?.includes("Tomasz Zielinski"),
    );
    expect(restoredHome).toBeDefined();
    expect(restoredHome).not.toHaveAttribute("aria-hidden");
    expect(restoredHome).not.toHaveAttribute("inert");

    act(() => vi.advanceTimersByTime(500));

    expect(container.querySelectorAll("main")).toHaveLength(1);
    restoredHome = container.querySelector("main") ?? undefined;
    expect(restoredHome).not.toHaveAttribute("aria-hidden");
    expect(restoredHome).not.toHaveAttribute("inert");
  });

});
