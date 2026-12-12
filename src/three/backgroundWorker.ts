// Runs the 3D background off the page's main thread, drawing into the canvas
// the page handed over (OffscreenCanvas), so its frames never block the page.
import type { FromWorker, ToWorker } from "./backgroundProtocol";
import { createBackgroundSceneInSteps, type BackgroundController } from "./backgroundScene";

type WorkerScope = {
  postMessage(message: FromWorker): void;
  onmessage: ((event: MessageEvent<ToWorker>) => void) | null;
  requestAnimationFrame?: (callback: FrameRequestCallback) => number;
  cancelAnimationFrame?: (handle: number) => void;
  close(): void;
};

const scope = self as unknown as WorkerScope;
let controller: BackgroundController | null = null;
let failed = false;

const fail = (error: unknown): void => {
  if (failed) return;
  failed = true;
  scope.postMessage({
    type: "failure",
    message: error instanceof Error ? error.message : String(error),
  });
};

// Dedicated workers have requestAnimationFrame in current browsers; a timer
// at display rate covers the rest.
const requestFrame = (callback: FrameRequestCallback): number =>
  scope.requestAnimationFrame
    ? scope.requestAnimationFrame(callback)
    : (setTimeout(() => callback(performance.now()), 16) as unknown as number);
const cancelFrame = (handle: number): void => {
  if (scope.cancelAnimationFrame) scope.cancelAnimationFrame(handle);
  else clearTimeout(handle);
};

scope.onmessage = (event) => {
  const message = event.data;
  if (message.type === "init") {
    createBackgroundSceneInSteps(message.canvas as unknown as HTMLCanvasElement, {
      onFailure: fail,
      requestFrame,
      cancelFrame,
    }).then(
      (created) => {
        controller = created;
        scope.postMessage({ type: "ready" });
      },
      fail,
    );
    return;
  }
  if (!controller || failed) return;
  try {
    switch (message.type) {
      case "start":
        controller.start();
        break;
      case "stop":
        controller.stop();
        break;
      case "resize":
        controller.resize(message.width, message.height, message.pixelRatio);
        break;
      case "pointer":
        controller.setPointer(message.x, message.y, message.speed);
        break;
      case "theme":
        controller.setTheme(message.theme);
        break;
      case "contentFocus":
        controller.setContentFocus(message.centerX, message.scale);
        break;
      case "renderStatic":
        controller.renderStatic();
        break;
      case "dispose":
        controller.dispose();
        controller = null;
        scope.close();
        break;
    }
  } catch (error) {
    fail(error);
  }
};
