// The page's side of the background worker: hands the canvas over and passes
// every controller call on as a message. Kept free of three.js.
import type { FromWorker, ToWorker, WorkerSceneTheme } from "./backgroundProtocol";
import type { BackgroundController, SceneTheme } from "./backgroundScene";

type WorkerLike = Pick<Worker, "postMessage" | "terminate"> & {
  onmessage: ((event: MessageEvent<FromWorker>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
};

/** True where the browser can draw WebGL into a canvas from a worker. */
export const canDrawInWorker = (canvas: HTMLCanvasElement): boolean =>
  typeof Worker !== "undefined" &&
  typeof OffscreenCanvas !== "undefined" &&
  typeof canvas.transferControlToOffscreen === "function";

const startWorker = (): WorkerLike =>
  // type "module": the dev server serves the worker as an ES module.
  new Worker(new URL("./backgroundWorker.ts", import.meta.url), { type: "module" });

const toWorkerTheme = (theme: SceneTheme): WorkerSceneTheme => ({
  background: String(theme.background),
  blendMode: theme.blendMode,
  particle: String(theme.particle),
  signal: String(theme.signal),
  connection: String(theme.connection),
});

/**
 * Starts the background in a worker. Resolves once the scene is built there;
 * a failure at any point is reported once through onFailure (and rejects the
 * promise if the scene was not built yet).
 */
export function createBackgroundSceneInWorker(
  canvas: HTMLCanvasElement,
  options: { onFailure?(error: unknown): void; createWorker?: () => WorkerLike } = {},
): Promise<BackgroundController> {
  const onFailure = options.onFailure ?? (() => undefined);
  return new Promise((resolve, reject) => {
    let worker: WorkerLike;
    let offscreen: OffscreenCanvas;
    try {
      offscreen = canvas.transferControlToOffscreen();
      worker = (options.createWorker ?? startWorker)();
    } catch (error) {
      onFailure(error);
      reject(error);
      return;
    }

    let ready = false;
    let closed = false;
    const post = (message: ToWorker, transfer: Transferable[] = []): void => {
      if (!closed) worker.postMessage(message, transfer);
    };
    const close = (): void => {
      if (closed) return;
      post({ type: "dispose" });
      closed = true;
      worker.terminate();
    };
    const fail = (error: Error): void => {
      if (closed) return;
      close();
      onFailure(error);
      if (!ready) reject(error);
    };

    const controller: BackgroundController = {
      start: () => post({ type: "start" }),
      stop: () => post({ type: "stop" }),
      resize: (width, height, pixelRatio) => post({ type: "resize", width, height, pixelRatio }),
      setPointer: (x, y, speed) => post({ type: "pointer", x, y, speed }),
      setTheme: (theme) => post({ type: "theme", theme: toWorkerTheme(theme) }),
      setContentFocus: (centerX, scale) => post({ type: "contentFocus", centerX, scale }),
      renderStatic: () => post({ type: "renderStatic" }),
      dispose: close,
    };

    worker.onmessage = (event) => {
      if (event.data.type === "ready") {
        ready = true;
        resolve(controller);
      } else {
        fail(new Error(event.data.message));
      }
    };
    worker.onerror = (event) => {
      event.preventDefault?.();
      fail(new Error(event.message || "Background worker failed"));
    };
    post({ type: "init", canvas: offscreen }, [offscreen]);
  });
}
