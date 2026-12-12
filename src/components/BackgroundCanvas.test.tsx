import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BackgroundController } from "../three/backgroundScene";
import { BackgroundCanvas, boostPointerSpeed } from "./BackgroundCanvas";

const sceneMocks = vi.hoisted(() => ({
  createBackgroundSceneInSteps: vi.fn(),
}));

vi.mock("../three/backgroundScene", () => ({
  createBackgroundSceneInSteps: sceneMocks.createBackgroundSceneInSteps,
  normalizePointer: (clientX: number, clientY: number, rect: DOMRect) => ({
    x: ((clientX - rect.left) / rect.width) * 2 - 1,
    y: 1 - ((clientY - rect.top) / rect.height) * 2,
  }),
  normalizePointerSpeed: (
    deltaX: number,
    deltaY: number,
    deltaMs: number,
    rect: DOMRect,
  ) => {
    if (deltaMs <= 0 || rect.width <= 0 || rect.height <= 0) return 0;
    const normalizedDistance = Math.hypot(deltaX / rect.width, deltaY / rect.height);
    return Math.min(normalizedDistance / (deltaMs / 1_000), 1);
  },
}));

let idleCallback: IdleRequestCallback;
const cancelIdleCallback = vi.fn();

async function flushBackgroundIdle(): Promise<void> {
  await act(async () => {
    idleCallback({
      didTimeout: false,
      timeRemaining: () => 20,
    });
    await Promise.resolve();
  });
}

function createController(): BackgroundController {
  return {
    start: vi.fn(),
    stop: vi.fn(),
    resize: vi.fn(),
    setPointer: vi.fn(),
    setTheme: vi.fn(),
    setContentFocus: vi.fn(),
    renderStatic: vi.fn(),
    dispose: vi.fn(),
  };
}

describe("BackgroundCanvas", () => {
  let controller: BackgroundController;
  let resizeCallback: ResizeObserverCallback;
  const observe = vi.fn();
  const disconnect = vi.fn();

  beforeEach(() => {
    window.history.replaceState({}, "", "/");
    controller = createController();
    sceneMocks.createBackgroundSceneInSteps.mockReset();
    sceneMocks.createBackgroundSceneInSteps.mockResolvedValue(controller);
    observe.mockReset();
    disconnect.mockReset();
    cancelIdleCallback.mockReset();
    vi.stubGlobal(
      "requestIdleCallback",
      vi.fn((callback: IdleRequestCallback) => {
        idleCallback = callback;
        return 41;
      }),
    );
    vi.stubGlobal("cancelIdleCallback", cancelIdleCallback);

    class ResizeObserverStub implements ResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        resizeCallback = callback;
      }

      observe = observe;
      unobserve = vi.fn();
      disconnect = disconnect;
    }

    vi.stubGlobal("ResizeObserver", ResizeObserverStub);
    vi.stubGlobal("devicePixelRatio", 2);
    vi.stubGlobal("WebGLRenderingContext", class WebGLRenderingContextStub {});
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    );
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    if (vi.isFakeTimers()) {
      vi.runOnlyPendingTimers();
      vi.useRealTimers();
    }
    vi.unstubAllGlobals();
  });

  it("keeps the calm field by default", async () => {
    render(<BackgroundCanvas theme="dark" />);
    await flushBackgroundIdle();

    expect(controller.setTheme).toHaveBeenLastCalledWith(
      expect.objectContaining({ particle: "#9a9a9a", signal: "#e6e6e6" }),
    );
    expect(controller.setContentFocus).toHaveBeenLastCalledWith(0.5, 1);
    expect(screen.getByTestId("background-canvas").style.getPropertyValue("--canvas-opacity")).toBe(
      "0.30",
    );
  });

  it("brightens the field and moves the dimmed area left when lively", async () => {
    const { rerender } = render(<BackgroundCanvas lively theme="dark" />);
    await flushBackgroundIdle();
    const canvas = screen.getByTestId("background-canvas");

    expect(controller.setTheme).toHaveBeenLastCalledWith(
      expect.objectContaining({ particle: "#b5b5b5", signal: "#ffffff" }),
    );
    expect(controller.setContentFocus).toHaveBeenLastCalledWith(0.3, 0.85);
    expect(canvas.style.getPropertyValue("--canvas-opacity")).toBe("0.72");

    rerender(<BackgroundCanvas lively={false} theme="light" />);

    expect(controller.setTheme).toHaveBeenLastCalledWith(
      expect.objectContaining({ particle: "#8a8a8a" }),
    );
    expect(controller.setContentFocus).toHaveBeenLastCalledWith(0.5, 1);
    expect(canvas.style.getPropertyValue("--canvas-opacity")).toBe("0.18");
  });

  it("boosts pointer speed within the 0–1 range", () => {
    expect(boostPointerSpeed(0)).toBeCloseTo(0.12);
    expect(boostPointerSpeed(0.2)).toBeCloseTo(0.48);
    expect(boostPointerSpeed(1)).toBe(1);
  });

  it("does not import or create the scene before idle", () => {
    render(<BackgroundCanvas theme="dark" />);
    expect(sceneMocks.createBackgroundSceneInSteps).not.toHaveBeenCalled();
  });

  it("creates an aria-hidden scene, observes its size, starts, and fully disposes", async () => {
    const { unmount } = render(<BackgroundCanvas theme="dark" />);
    const canvas = screen.getByTestId("background-canvas");
    await flushBackgroundIdle();

    expect(canvas).toHaveAttribute("aria-hidden", "true");
    expect(sceneMocks.createBackgroundSceneInSteps).toHaveBeenCalledWith(
      canvas,
      expect.objectContaining({ onFailure: expect.any(Function) }),
    );
    expect(observe).toHaveBeenCalledWith(canvas);
    expect(controller.start).toHaveBeenCalledOnce();

    unmount();

    expect(disconnect).toHaveBeenCalledOnce();
    expect(controller.dispose).toHaveBeenCalledOnce();
  });

  it("tears down every scene integration after an asynchronous failure", async () => {
    const removeWindowListener = vi.spyOn(window, "removeEventListener");
    const removeDocumentListener = vi.spyOn(document, "removeEventListener");
    const { rerender, unmount } = render(<BackgroundCanvas theme="dark" />);
    const canvas = screen.getByTestId("background-canvas") as HTMLCanvasElement;
    await flushBackgroundIdle();
    vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 200,
      height: 100,
    } as DOMRect);
    const options = sceneMocks.createBackgroundSceneInSteps.mock.calls[0]?.[1] as {
      onFailure(error: unknown): void;
    };

    act(() => options.onFailure(new Error("render failed")));

    expect(canvas).not.toBeVisible();
    expect(disconnect).toHaveBeenCalledOnce();
    expect(removeWindowListener).toHaveBeenCalledWith("pointermove", expect.any(Function));
    expect(removeDocumentListener).toHaveBeenCalledWith(
      "visibilitychange",
      expect.any(Function),
    );
    expect(controller.dispose).toHaveBeenCalledOnce();

    const callsAfterFailure = {
      renderStatic: vi.mocked(controller.renderStatic).mock.calls.length,
      resize: vi.mocked(controller.resize).mock.calls.length,
      setPointer: vi.mocked(controller.setPointer).mock.calls.length,
      setTheme: vi.mocked(controller.setTheme).mock.calls.length,
      start: vi.mocked(controller.start).mock.calls.length,
      stop: vi.mocked(controller.stop).mock.calls.length,
    };

    act(() => {
      resizeCallback(
        [{ contentRect: { width: 900, height: 600 } } as ResizeObserverEntry],
        {} as ResizeObserver,
      );
      window.dispatchEvent(new MouseEvent("pointermove", { clientX: 200, clientY: 0 }));
      document.dispatchEvent(new Event("visibilitychange"));
    });
    rerender(<BackgroundCanvas theme="light" />);

    expect(controller.renderStatic).toHaveBeenCalledTimes(callsAfterFailure.renderStatic);
    expect(controller.resize).toHaveBeenCalledTimes(callsAfterFailure.resize);
    expect(controller.setPointer).toHaveBeenCalledTimes(callsAfterFailure.setPointer);
    expect(controller.setTheme).toHaveBeenCalledTimes(callsAfterFailure.setTheme);
    expect(controller.start).toHaveBeenCalledTimes(callsAfterFailure.start);
    expect(controller.stop).toHaveBeenCalledTimes(callsAfterFailure.stop);

    unmount();
    expect(disconnect).toHaveBeenCalledOnce();
    expect(controller.dispose).toHaveBeenCalledOnce();
  });

  it("hides without creating a scene when WebGL is unsupported", () => {
    vi.stubGlobal("WebGLRenderingContext", undefined);

    render(<BackgroundCanvas theme="dark" />);

    expect(sceneMocks.createBackgroundSceneInSteps).not.toHaveBeenCalled();
    expect(screen.getByTestId("background-canvas")).not.toBeVisible();
  });

});
