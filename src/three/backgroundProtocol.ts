// Messages between the page and the background worker (backgroundWorker.ts).
// Kept free of three.js so the page side stays small.

export type WorkerSceneTheme = {
  background: string;
  blendMode: "additive" | "normal";
  particle: string;
  signal: string;
  connection: string;
};

export type ToWorker =
  | { type: "init"; canvas: OffscreenCanvas }
  | { type: "start" }
  | { type: "stop" }
  | { type: "resize"; width: number; height: number; pixelRatio: number }
  | { type: "pointer"; x: number; y: number; speed: number }
  | { type: "theme"; theme: WorkerSceneTheme }
  | { type: "contentFocus"; centerX: number; scale: number }
  | { type: "renderStatic" }
  | { type: "dispose" };

export type FromWorker = { type: "ready" } | { type: "failure"; message: string };
