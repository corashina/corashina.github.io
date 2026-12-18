import * as THREE from "three";
import {
  createParticleField,
  lowerQuality,
  selectQualityTier,
  type ParticleBlendMode,
  type ParticleFieldController,
  type ParticlePalette,
  type QualityTier,
} from "./particleField";

export type SceneTheme = ParticlePalette & {
  background: THREE.ColorRepresentation;
  blendMode: ParticleBlendMode;
};

export type BackgroundController = {
  start(): void;
  stop(): void;
  resize(width: number, height: number, pixelRatio: number): void;
  setPointer(x: number, y: number, speed: number): void;
  setTheme(theme: SceneTheme): void;
  /** Where the text sits (0–1 across the screen) and how wide its dimmed area is. */
  setContentFocus(centerX: number, scale: number): void;
  renderStatic(): void;
  dispose(): void;
};

export type BackgroundSceneDependencies = {
  createRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer;
  requestFrame(callback: FrameRequestCallback): number;
  cancelFrame(handle: number): void;
};

export type BackgroundSceneOptions = Partial<BackgroundSceneDependencies> & {
  createField?: typeof createParticleField;
  hardwareConcurrency?: number;
  onFailure?(error: unknown): void;
  staticQuality?: QualityTier;
  /** Defaults to isSoftwareRenderer: when true, start() draws one still frame instead of animating. */
  drawsInSoftware?(renderer: THREE.WebGLRenderer): boolean;
};

export const capPixelRatio = (value: number): number =>
  Math.min(Math.max(value, 1), 1.5);

export { normalizePointer, normalizePointerSpeed } from "./pointer";

/**
 * True when the browser draws WebGL on the CPU (no GPU, as in Lighthouse and
 * PageSpeed Insights, or with hardware acceleration off). Animating there costs
 * the whole page, so the background shows one still frame instead.
 */
export function isSoftwareRenderer(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(
      gl.getParameter(debugInfo ? debugInfo.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "",
    );
    return /swiftshader|llvmpipe|softpipe|software|basic render driver/i.test(name);
  } catch {
    return false;
  }
}

const defaultDependencies: BackgroundSceneDependencies = {
  createRenderer: (canvas) =>
    new THREE.WebGLRenderer({
      antialias: true,
      canvas,
    }),
  requestFrame: (callback) => window.requestAnimationFrame(callback),
  cancelFrame: (handle) => window.cancelAnimationFrame(handle),
};

/** Lets the browser handle input and paint before the next start-up step. */
export const yieldToMain = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

/** Shader warm-up for each controller, kept out of the public controller API. */
const shaderWarmUps = new WeakMap<
  BackgroundController,
  (pause: () => Promise<void>) => Promise<void>
>();

const SAMPLE_FRAMES = 90;
const SLOW_FRAME_MS = 22;
const REQUIRED_SLOW_FRAMES = 45;
const QUALITY_FADE_SECONDS = 0.4;
const MAX_SIMULATION_DELTA_MS = 50;
const INITIAL_FRAME_DELTA_SECONDS = 1 / 60;
const TARGET_DAMPING_RATE = -Math.log(1 - 0.035) * 60;
const THEME_DAMPING_RATE = -Math.log(1 - 0.99) / 0.22;
const QUALITY_MIX = { low: 0, medium: 1, high: 2 } as const;

export function createBackgroundScene(
  canvas: HTMLCanvasElement,
  options: BackgroundSceneOptions = {},
): BackgroundController {
  const createRenderer = options.createRenderer ?? defaultDependencies.createRenderer;
  const requestFrame = options.requestFrame ?? defaultDependencies.requestFrame;
  const cancelFrame = options.cancelFrame ?? defaultDependencies.cancelFrame;
  const createField = options.createField ?? createParticleField;
  const onFailure = options.onFailure ?? (() => undefined);
  const staticQuality = options.staticQuality;
  const hardwareConcurrency =
    options.hardwareConcurrency ??
    (typeof navigator === "undefined" ? 4 : navigator.hardwareConcurrency);
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = createRenderer(canvas);
  } catch (error) {
    onFailure(error);
    throw error;
  }
  const still = (options.drawsInSoftware ?? isSoftwareRenderer)(renderer);
  let field: ParticleFieldController | undefined;
  let scene: THREE.Scene;
  let camera: THREE.PerspectiveCamera;
  try {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(42, 1, 1, 4000);
    camera.position.set(0, 0, 1050);
    field = createField("high");
    scene.add(field.group);
  } catch (error) {
    field?.dispose();
    renderer.dispose();
    onFailure(error);
    throw error;
  }
  const pointer = new THREE.Vector2();
  const pointerTarget = new THREE.Vector2();
  let pointerSpeed = 0;
  let pointerSpeedTarget = 0;
  const particleColor = new THREE.Color("#aeb4ba");
  const particleTarget = particleColor.clone();
  const signalColor = new THREE.Color("#f4f6f7");
  const signalTarget = signalColor.clone();
  const connectionColor = new THREE.Color("#697078");
  const connectionTarget = connectionColor.clone();
  const clearColor = new THREE.Color("#222222");
  const clearTarget = clearColor.clone();

  let frameHandle: number | null = null;
  let running = false;
  let disposed = false;
  let failureReported = false;
  let elapsedTime = 0;
  // The first frame takes the theme colours at once; easing from the
  // placeholder colours would flash grey before the particles fade in.
  let firstFrameDrawn = false;
  let previousTimestamp: number | null = null;
  let onContextLost: (event: Event) => void;
  let qualityTier: QualityTier = "high";
  let qualityInitialized = false;
  let warmupFrames = 0;
  let viewportWidth = 1;
  let viewportHeight = 1;
  let contentCenterX = 0.5;
  let contentScale = 1;
  const applyContentMask = (): void => {
    field?.setContentMask(
      contentCenterX,
      0.5,
      Math.min(0.28, 300 / viewportWidth) * contentScale,
      Math.min(0.42, 420 / viewportHeight) * contentScale,
    );
  };
  let sampleFrames = 0;
  let slowFrames = 0;
  let performanceLocked = false;
  let qualityTransition: { from: number; to: QualityTier; elapsed: number } | null = null;
  let pendingQualityTier: QualityTier | null = null;

  const disposeResources = (): void => {
    if (disposed) return;
    disposed = true;
    running = false;
    previousTimestamp = null;
    if (frameHandle !== null) {
      cancelFrame(frameHandle);
      frameHandle = null;
    }
    canvas.removeEventListener("webglcontextlost", onContextLost);
    renderer.debug.onShaderError = null;
    scene.remove(field.group);
    field.dispose();
    renderer.dispose();
  };

  const reportFailure = (error: unknown): void => {
    if (failureReported) return;
    failureReported = true;
    disposeResources();
    onFailure(error);
  };

  onContextLost = (event): void => {
    event.preventDefault();
    reportFailure(new Error("WebGL context lost"));
  };

  const applyTargets = (pointerAmount: number, themeAmount: number): void => {
    pointer.lerp(pointerTarget, pointerAmount);
    pointerSpeed += (pointerSpeedTarget - pointerSpeed) * pointerAmount;
    particleColor.lerp(particleTarget, themeAmount);
    signalColor.lerp(signalTarget, themeAmount);
    connectionColor.lerp(connectionTarget, themeAmount);
    clearColor.lerp(clearTarget, themeAmount);
    field.setPointer(pointer.x * 900, pointer.y * 520, pointerSpeed);
    field.setColors({
      particle: particleColor,
      signal: signalColor,
      connection: connectionColor,
    });
    renderer.setClearColor(clearColor, 1);
  };

  const beginQualityTransition = (to: QualityTier): void => {
    if (QUALITY_MIX[to] >= QUALITY_MIX[qualityTier]) return;
    if (qualityTransition) {
      if (
        QUALITY_MIX[to] < QUALITY_MIX[qualityTransition.to] &&
        (!pendingQualityTier || QUALITY_MIX[to] < QUALITY_MIX[pendingQualityTier])
      ) {
        pendingQualityTier = to;
      }
      return;
    }
    qualityTransition = { from: QUALITY_MIX[qualityTier], to, elapsed: 0 };
  };

  const applyLowestQualityImmediately = (requestedTier?: QualityTier): void => {
    const candidates = [
      qualityTier,
      qualityTransition?.to,
      pendingQualityTier,
      requestedTier,
    ].filter((tier): tier is QualityTier => tier !== null && tier !== undefined);
    qualityTier = candidates.reduce((lowest, tier) =>
      QUALITY_MIX[tier] < QUALITY_MIX[lowest] ? tier : lowest,
    );
    qualityTransition = null;
    pendingQualityTier = null;
    field.setQuality(qualityTier);
    field.setQualityMix(QUALITY_MIX[qualityTier]);
  };

  const samplePerformance = (deltaMs: number): void => {
    if (!qualityInitialized || performanceLocked || qualityTransition) return;
    if (warmupFrames < 30) {
      warmupFrames += 1;
      return;
    }
    sampleFrames += 1;
    if (deltaMs > SLOW_FRAME_MS) slowFrames += 1;
    if (sampleFrames < SAMPLE_FRAMES) return;
    if (slowFrames >= REQUIRED_SLOW_FRAMES && qualityTier !== "low") {
      performanceLocked = true;
      beginQualityTransition(lowerQuality(qualityTier));
    }
    sampleFrames = 0;
    slowFrames = 0;
  };

  const updateQualityTransition = (deltaSeconds: number): void => {
    if (!qualityTransition) return;
    qualityTransition.elapsed += deltaSeconds;
    const progress = Math.min(qualityTransition.elapsed / QUALITY_FADE_SECONDS, 1);
    const targetMix = QUALITY_MIX[qualityTransition.to];
    field.setQualityMix(
      THREE.MathUtils.lerp(qualityTransition.from, targetMix, progress),
    );
    if (progress < 1) return;
    qualityTier = qualityTransition.to;
    field.setQuality(qualityTier);
    qualityTransition = null;
    const pendingTier = pendingQualityTier;
    pendingQualityTier = null;
    if (pendingTier) beginQualityTransition(pendingTier);
  };

  const animate: FrameRequestCallback = (timestamp) => {
    frameHandle = null;
    if (!running || disposed) return;
    const deltaMs =
      previousTimestamp === null ? 0 : Math.max(timestamp - previousTimestamp, 0);
    const simulationDeltaMs = Math.min(deltaMs, MAX_SIMULATION_DELTA_MS);
    const dampingDeltaSeconds =
      previousTimestamp === null
        ? INITIAL_FRAME_DELTA_SECONDS
        : simulationDeltaMs * 0.001;
    elapsedTime += simulationDeltaMs * 0.001;
    previousTimestamp = timestamp;
    samplePerformance(deltaMs);
    updateQualityTransition(simulationDeltaMs * 0.001);
    pointerSpeedTarget *= Math.exp(-simulationDeltaMs * 0.001 * 3.2);
    try {
      applyTargets(
        1 - Math.exp(-TARGET_DAMPING_RATE * dampingDeltaSeconds),
        firstFrameDrawn ? 1 - Math.exp(-THEME_DAMPING_RATE * dampingDeltaSeconds) : 1,
      );
      field.setTime(elapsedTime);
      renderer.render(scene, camera);
      firstFrameDrawn = true;
    } catch (error) {
      reportFailure(error);
      return;
    }
    if (running && !disposed) frameHandle = requestFrame(animate);
  };

  /** The frame shown instead of the animation when drawing in software. */
  const drawStill = (): void => {
    if (!still || !running || disposed) return;
    try {
      applyTargets(1, 1);
      field.setTime(18);
      renderer.render(scene, camera);
    } catch (error) {
      reportFailure(error);
    }
  };

  const controller: BackgroundController = {
    start(): void {
      if (running || disposed) return;
      running = true;
      previousTimestamp = null;
      if (still) {
        drawStill();
        return;
      }
      frameHandle = requestFrame(animate);
    },
    stop(): void {
      running = false;
      previousTimestamp = null;
      if (frameHandle === null) return;
      cancelFrame(frameHandle);
      frameHandle = null;
    },
    setContentFocus(centerX: number, scale: number): void {
      contentCenterX = centerX;
      contentScale = scale;
      applyContentMask();
      drawStill();
    },
    resize(width: number, height: number, pixelRatio: number): void {
      const safeWidth = Math.max(width, 1);
      const safeHeight = Math.max(height, 1);
      const safePixelRatio = capPixelRatio(pixelRatio);
      renderer.setPixelRatio(safePixelRatio);
      renderer.setSize(safeWidth, safeHeight, false);
      camera.aspect = safeWidth / safeHeight;
      camera.updateProjectionMatrix();
      viewportWidth = safeWidth;
      viewportHeight = safeHeight;
      applyContentMask();

      const selectedTier = selectQualityTier(
        safeWidth,
        safeHeight,
        safePixelRatio,
        hardwareConcurrency,
      );
      if (!qualityInitialized) {
        qualityTier = selectedTier;
        qualityInitialized = true;
        field.setQuality(qualityTier);
        field.setQualityMix(QUALITY_MIX[qualityTier]);
      } else if (QUALITY_MIX[selectedTier] < QUALITY_MIX[qualityTier]) {
        if (running && !still) beginQualityTransition(selectedTier);
        else applyLowestQualityImmediately(selectedTier);
      }
      drawStill();
    },
    setPointer(x: number, y: number, speed: number): void {
      pointerTarget.set(x, y);
      pointerSpeedTarget = Math.min(Math.max(speed, 0), 1);
    },
    setTheme(theme: SceneTheme): void {
      particleTarget.set(theme.particle);
      signalTarget.set(theme.signal);
      connectionTarget.set(theme.connection);
      clearTarget.set(theme.background);
      field.setBlendMode(theme.blendMode);
      drawStill();
    },
    renderStatic(): void {
      if (disposed) return;
      if (staticQuality) {
        qualityTier = staticQuality;
        qualityTransition = null;
        pendingQualityTier = null;
        field.setQuality(staticQuality);
        field.setQualityMix(QUALITY_MIX[staticQuality]);
      } else {
        applyLowestQualityImmediately();
      }
      pointer.set(0, 0);
      pointerTarget.set(0, 0);
      pointerSpeed = 0;
      pointerSpeedTarget = 0;
      try {
        applyTargets(1, 1);
        field.setTime(18);
        renderer.render(scene, camera);
      } catch (error) {
        reportFailure(error);
      }
    },
    dispose(): void {
      disposeResources();
    },
  };

  canvas.addEventListener("webglcontextlost", onContextLost);
  renderer.debug.onShaderError = () => {
    reportFailure(new Error("Background shader compilation failed"));
  };

  try {
    renderer.compile(scene, camera);
    if (failureReported) throw new Error("Background shader compilation failed");
  } catch (error) {
    reportFailure(error);
    throw error;
  }

  shaderWarmUps.set(controller, async (pause) => {
    try {
      // compileAsync lets the GPU driver link the shaders without blocking the
      // page, where the browser supports it.
      if (typeof renderer.compileAsync === "function") {
        await renderer.compileAsync(scene, camera);
      }
      // The first draw of each part still uploads its buffers and finishes its
      // shader, so draw the parts one at a time into a single pixel. Nothing
      // visible is drawn; the first real frame then has no set-up left to do.
      const parts = [...field.group.children];
      renderer.setScissor(0, 0, 1, 1);
      renderer.setScissorTest(true);
      try {
        for (const part of parts) {
          if (disposed) return;
          parts.forEach((other) => {
            other.visible = other === part;
          });
          renderer.render(scene, camera);
          await pause();
        }
      } finally {
        parts.forEach((part) => {
          part.visible = true;
        });
        if (!disposed) renderer.setScissorTest(false);
      }
    } catch (error) {
      reportFailure(error);
    }
  });

  return controller;
}

/**
 * Creates the same scene as createBackgroundScene, but in separate steps
 * (renderer, particle field, shaders) with a pause between them, so start-up
 * never blocks the page in one long task.
 */
export async function createBackgroundSceneInSteps(
  canvas: HTMLCanvasElement,
  options: BackgroundSceneOptions & { pause?: () => Promise<void> } = {},
): Promise<BackgroundController> {
  const { pause = yieldToMain, ...sceneOptions } = options;
  const createRenderer = sceneOptions.createRenderer ?? defaultDependencies.createRenderer;
  const createField = sceneOptions.createField ?? createParticleField;
  const onFailure = sceneOptions.onFailure ?? (() => undefined);

  await pause();
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = createRenderer(canvas);
  } catch (error) {
    onFailure(error);
    throw error;
  }

  await pause();
  let field: ParticleFieldController;
  try {
    field = createField("high");
  } catch (error) {
    renderer.dispose();
    onFailure(error);
    throw error;
  }

  await pause();
  const controller = createBackgroundScene(canvas, {
    ...sceneOptions,
    createRenderer: () => renderer,
    createField: () => field,
  });
  await shaderWarmUps.get(controller)?.(pause);
  return controller;
}
