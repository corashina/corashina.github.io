import { describe, expect, it, vi } from "vitest";
import type { FromWorker } from "./backgroundProtocol";
import { canDrawInWorker, createBackgroundSceneInWorker } from "./backgroundWorkerHost";

function fakeWorker() {
  const worker = {
    postMessage: vi.fn(),
    terminate: vi.fn(),
    onmessage: null as ((event: MessageEvent<FromWorker>) => void) | null,
    onerror: null as ((event: ErrorEvent) => void) | null,
    reply: (data: FromWorker) => worker.onmessage?.({ data } as MessageEvent<FromWorker>),
  };
  return worker;
}

function fakeCanvas() {
  const offscreen = { offscreen: true } as unknown as OffscreenCanvas;
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { transferControlToOffscreen: vi.fn(() => offscreen) });
  return { canvas, offscreen };
}

describe("background worker host", () => {
  it("draws in a worker only where OffscreenCanvas is available", () => {
    expect(canDrawInWorker(document.createElement("canvas"))).toBe(false);
    vi.stubGlobal("Worker", class {});
    vi.stubGlobal("OffscreenCanvas", class {});
    expect(canDrawInWorker(fakeCanvas().canvas)).toBe(true);
    vi.unstubAllGlobals();
  });

  it("hands the canvas over, waits for the scene and forwards calls", async () => {
    const worker = fakeWorker();
    const { canvas, offscreen } = fakeCanvas();
    const pending = createBackgroundSceneInWorker(canvas, { createWorker: () => worker });

    expect(worker.postMessage).toHaveBeenCalledWith({ type: "init", canvas: offscreen }, [offscreen]);
    worker.reply({ type: "ready" });
    const controller = await pending;

    controller.resize(800, 600, 2);
    controller.setPointer(0.5, -0.5, 0.2);
    controller.setTheme({
      background: "#000000",
      blendMode: "additive",
      particle: "#9a9a9a",
      signal: "#e6e6e6",
      connection: "#4d4d4d",
    });
    controller.setContentFocus(0.3, 0.85);
    controller.start();
    controller.stop();
    expect(worker.postMessage.mock.calls.slice(1).map(([message]) => message)).toEqual([
      { type: "resize", width: 800, height: 600, pixelRatio: 2 },
      { type: "pointer", x: 0.5, y: -0.5, speed: 0.2 },
      {
        type: "theme",
        theme: {
          background: "#000000",
          blendMode: "additive",
          particle: "#9a9a9a",
          signal: "#e6e6e6",
          connection: "#4d4d4d",
        },
      },
      { type: "contentFocus", centerX: 0.3, scale: 0.85 },
      { type: "start" },
      { type: "stop" },
    ]);

    controller.dispose();
    controller.dispose();
    expect(worker.postMessage).toHaveBeenLastCalledWith({ type: "dispose" }, []);
    expect(worker.terminate).toHaveBeenCalledOnce();
    controller.start();
    expect(worker.postMessage).toHaveBeenLastCalledWith({ type: "dispose" }, []);
  });

  it("rejects and reports once when the worker cannot build the scene", async () => {
    const worker = fakeWorker();
    const onFailure = vi.fn();
    const pending = createBackgroundSceneInWorker(fakeCanvas().canvas, {
      createWorker: () => worker,
      onFailure,
    });

    worker.reply({ type: "failure", message: "no WebGL" });
    worker.reply({ type: "failure", message: "no WebGL" });

    await expect(pending).rejects.toThrow("no WebGL");
    expect(onFailure).toHaveBeenCalledOnce();
    expect(worker.terminate).toHaveBeenCalledOnce();
  });

  it("reports a later worker crash and stops sending messages", async () => {
    const worker = fakeWorker();
    const onFailure = vi.fn();
    const pending = createBackgroundSceneInWorker(fakeCanvas().canvas, {
      createWorker: () => worker,
      onFailure,
    });
    worker.reply({ type: "ready" });
    const controller = await pending;

    worker.onerror?.({ message: "boom", preventDefault: vi.fn() } as unknown as ErrorEvent);

    expect(onFailure).toHaveBeenCalledExactlyOnceWith(new Error("boom"));
    const calls = worker.postMessage.mock.calls.length;
    controller.start();
    expect(worker.postMessage).toHaveBeenCalledTimes(calls);
  });
});
