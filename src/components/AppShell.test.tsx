import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MemoryRouter,
  useNavigate,
  type NavigateFunction,
} from "react-router-dom";
import { App } from "../app/App";

const sceneMocks = vi.hoisted(() => ({
  createBackgroundSceneInSteps: vi.fn(),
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
  createBackgroundSceneInSteps: sceneMocks.createBackgroundSceneInSteps,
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
    sceneMocks.createBackgroundSceneInSteps.mockReset();
    sceneMocks.createBackgroundSceneInSteps.mockResolvedValue({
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

  it("renders the top bar with contact icons and controls, without the name", async () => {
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
    expect(within(navigation).queryByRole("link", { name: "Tomasz Zielinski" })).toBeNull();
    expect(screen.getByText("Hi, I'm Tomasz.")).toBeInTheDocument();
    expect(screen.getByText("I build stuff, with or without AI.")).toBeInTheDocument();
    const links = within(navigation).getByRole("list", { name: "Contact links" });
    expect(
      within(links).getAllByRole("link").map((link) => [link.getAttribute("aria-label"), link.getAttribute("href")]),
    ).toEqual([
      ["corashina@gmail.com", "mailto:corashina@gmail.com"],
      ["CV", "/tomasz_zielinski.pdf"],
      ["GitHub", "https://github.com/corashina"],
      ["LinkedIn", "https://www.linkedin.com/in/corashina/"],
    ]);
    const cvLink = within(links).getByRole("link", { name: "CV" });
    expect(cvLink).toHaveAttribute("target", "_blank");
    expect(cvLink).toHaveAttribute("rel", "noopener noreferrer");
    expect(within(links).getByRole("link", { name: "GitHub" })).not.toHaveAttribute("target");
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
    expect(screen.getByRole("heading", { level: 2, name: "About me" })).toBeInTheDocument();
  });

  it("starts dark when the system prefers dark and switches to light", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>,
    );

    expect(document.body).toHaveClass("dark");
    expect(document.body.style.colorScheme).toBe("dark");
    const themeButton = screen.getByRole("button", { name: "Switch to light theme" });

    await user.click(themeButton);
    await flushBackgroundIdle();

    expect(document.body).toHaveClass("light");
    expect(document.body).not.toHaveClass("dark");
    expect(document.body.style.colorScheme).toBe("light");
    const controller = await sceneMocks.createBackgroundSceneInSteps.mock.results[0]?.value;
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
    localStorage.setItem("theme", "dark");
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>,
    );

    expect(document.body).toHaveClass("dark");
  });

  it("drops an old blue pick and follows the system setting", () => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));
    localStorage.setItem("theme", "blue");
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>,
    );

    expect(document.body).toHaveClass("light");
  });

  it("swaps between the one page and the 404 page without a slide", async () => {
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

    await act(async () => navigate?.("/missing"));
    await waitForPageHeading("404");
    expect(container.querySelectorAll("main")).toHaveLength(1);
    expect(screen.queryByRole("heading", { name: "About me" })).not.toBeInTheDocument();

    await act(async () => navigate?.(-1));
    await waitForPageHeading("About me");
    expect(container.querySelectorAll("main")).toHaveLength(1);
    expect(screen.getByRole("main")).not.toHaveAttribute("inert");
  });

  it("switches the language in place, without leaving or remounting the page", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>,
    );
    await screen.findByRole("heading", { level: 2, name: "About me" });
    const main = container.querySelector("main");

    await user.click(screen.getByRole("button", { name: "Polska wersja" }));

    expect(await screen.findByRole("heading", { level: 2, name: "O mnie" })).toBeInTheDocument();
    expect(container.querySelectorAll("main")).toHaveLength(1);
    expect(container.querySelector("main")).toBe(main);
  });
});
