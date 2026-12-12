// Pointer maths for the background, kept free of three.js so the page can use
// it while the scene itself runs in a worker.

export const normalizePointer = (
  clientX: number,
  clientY: number,
  rect: DOMRect,
): { x: number; y: number } => ({
  x: ((clientX - rect.left) / rect.width) * 2 - 1,
  y: 1 - ((clientY - rect.top) / rect.height) * 2,
});

export function normalizePointerSpeed(
  deltaX: number,
  deltaY: number,
  deltaMs: number,
  rect: DOMRect,
): number {
  if (deltaMs <= 0 || rect.width <= 0 || rect.height <= 0) return 0;
  const normalizedDistance = Math.hypot(deltaX / rect.width, deltaY / rect.height);
  return Math.min(normalizedDistance / (deltaMs / 1_000), 1);
}
