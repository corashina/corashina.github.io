import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createBackgroundScene,
  createBackgroundSceneInSteps,
  isSoftwareRenderer,
} from "./backgroundScene";
import { createParticleField } from "./particleField";

afterEach(() => {
  vi.restoreAllMocks();
});

function createSceneSetup(onFailure = vi.fn()) {
  const canvas = document.createElement("canvas");
  const renderer = {
    compile: vi.fn(),
    setScissor: vi.fn(),
    setScissorTest: vi.fn(),
    debug: { onShaderError: null as (() => void) | null },
    setPixelRatio: vi.fn(),
    setSize: vi.fn(),
    setClearColor: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
  };
  const callbacks = new Map<number, FrameRequestCallback>();
  let nextFrame = 1;
  const dependencies = {
    createRenderer: vi.fn(() => renderer as unknown as THREE.WebGLRenderer),
    requestFrame: vi.fn((callback) => {
      const id = nextFrame++;
      callbacks.set(id, callback);
      return id;
    }),
    cancelFrame: vi.fn((id) => callbacks.delete(id)),
    onFailure,
  };

  return { callbacks, canvas, dependencies, onFailure, renderer };
}

function createHarness() {
  const setup = createSceneSetup();
  const controller = createBackgroundScene(setup.canvas, setup.dependencies);

  return { ...setup, controller };
}

function renderedScene(renderer: ReturnType<typeof createHarness>["renderer"]): THREE.Scene {
  return renderer.render.mock.calls.at(-1)?.[0] as THREE.Scene;
}

function renderedField(renderer: ReturnType<typeof createSceneSetup>["renderer"]): THREE.Group {
  return renderedScene(renderer).children.find(
    (child) => child instanceof THREE.Group,
  ) as THREE.Group;
}

describe("background scene controller", () => {
  it("draws the first frame in the theme colours, without easing from the placeholder", () => {
    const { callbacks, controller, renderer } = createHarness();
    controller.setTheme({
      background: "#ffffff",
      blendMode: "normal",
      particle: "#8a8a8a",
      signal: "#111111",
      connection: "#c2c2c2",
    });
    controller.start();
    const [frame] = callbacks.values();
    frame?.(16);

    const clearColor = renderer.setClearColor.mock.calls.at(-1)?.[0] as THREE.Color;
    expect(clearColor.getHexString()).toBe("ffffff");
  });

  it("keeps the text mask on resize and moves it when the content focus changes", () => {
    const setup = createSceneSetup();
    let setContentMask: ReturnType<typeof vi.fn> | undefined;
    const controller = createBackgroundScene(setup.canvas, {
      ...setup.dependencies,
      createField: (tier) => {
        const field = createParticleField(tier);
        setContentMask = vi.spyOn(field, "setContentMask") as unknown as ReturnType<typeof vi.fn>;
        return field;
      },
    });

    controller.resize(1500, 1000, 1);
    expect(setContentMask).toHaveBeenLastCalledWith(0.5, 0.5, 0.2, 0.42);

    controller.setContentFocus(0.3, 0.5);
    expect(setContentMask).toHaveBeenLastCalledWith(0.3, 0.5, 0.1, 0.21);

    controller.resize(3000, 2000, 1);
    expect(setContentMask).toHaveBeenLastCalledWith(0.3, 0.5, 0.05, 0.105);
    controller.dispose();
  });

  it("preflights shader compilation and disposes once when it fails", () => {
    const setup = createSceneSetup();
    setup.renderer.compile.mockImplementation(() => {
      setup.renderer.debug.onShaderError?.();
    });

    expect(() => createBackgroundScene(setup.canvas, setup.dependencies)).toThrow(
      "Background shader compilation failed",
    );
    expect(setup.onFailure).toHaveBeenCalledOnce();
    expect(setup.renderer.dispose).toHaveBeenCalledOnce();
  });

  it("reports an asynchronous render failure once, stops frames, and disposes", () => {
    const { callbacks, controller, dependencies, onFailure, renderer } = createHarness();
    renderer.render.mockImplementationOnce(() => {
      throw new Error("render failed");
    });

    controller.start();
    callbacks.get(1)?.(1_000);

    expect(onFailure).toHaveBeenCalledOnce();
    expect(dependencies.requestFrame).toHaveBeenCalledOnce();
    expect(callbacks.has(2)).toBe(false);
    expect(renderer.dispose).toHaveBeenCalledOnce();
  });

  it("caps visible frame deltas and excludes hidden time when animation resumes", () => {
    const { callbacks, controller, renderer } = createHarness();

    controller.start();
    callbacks.get(1)?.(1_000);
    callbacks.get(2)?.(1_500);
    const beforePause = (
      (renderedField(renderer).children[0] as THREE.Points).material as THREE.ShaderMaterial
    ).uniforms.uTime.value as number;

    controller.stop();
    controller.start();
    callbacks.get(4)?.(10_000);
    const afterResume = (
      (renderedField(renderer).children[0] as THREE.Points).material as THREE.ShaderMaterial
    ).uniforms.uTime.value as number;
    callbacks.get(5)?.(10_250);
    const afterNextFrame = (
      (renderedField(renderer).children[0] as THREE.Points).material as THREE.ShaderMaterial
    ).uniforms.uTime.value as number;

    expect(beforePause).toBeCloseTo(0.05);
    expect(afterResume).toBeCloseTo(beforePause);
    expect(afterNextFrame).toBeCloseTo(0.1);
  });

  it("stops and disposes the frame, geometry, materials, and renderer", () => {
    const { callbacks, controller, dependencies, renderer } = createHarness();
    controller.renderStatic();
    const field = renderedField(renderer);
    const resources = field.children.flatMap((child) => {
      const renderable = child as THREE.Points | THREE.Mesh | THREE.LineSegments;
      return [renderable.geometry, renderable.material];
    }) as Array<{ dispose(): void }>;
    const resourceDisposes = resources.map((resource) => vi.spyOn(resource, "dispose"));

    controller.start();
    controller.stop();
    expect(dependencies.cancelFrame).toHaveBeenCalledWith(1);
    expect(callbacks.size).toBe(0);

    controller.start();
    controller.dispose();

    expect(dependencies.cancelFrame).toHaveBeenLastCalledWith(2);
    resourceDisposes.forEach((dispose) => expect(dispose).toHaveBeenCalledOnce());
    expect(renderer.dispose).toHaveBeenCalledOnce();
  });

});

describe("stepped background start-up", () => {
  it("pauses between the renderer, the field and the shaders, then warms shaders up", async () => {
    const setup = createSceneSetup();
    const compileAsync = vi.fn(() => Promise.resolve());
    Object.assign(setup.renderer, { compileAsync });
    const steps: string[] = [];
    const pause = vi.fn(async () => {
      steps.push("pause");
    });
    const createRenderer = vi.fn(() => {
      steps.push("renderer");
      return setup.dependencies.createRenderer();
    });
    const createField = vi.fn((tier: Parameters<typeof createParticleField>[0]) => {
      steps.push("field");
      return createParticleField(tier);
    });

    const controller = await createBackgroundSceneInSteps(setup.canvas, {
      ...setup.dependencies,
      createRenderer,
      createField,
      pause,
    });

    expect(steps).toEqual([
      "pause", "renderer", "pause", "field", "pause", "pause", "pause", "pause",
    ]);
    expect(createRenderer).toHaveBeenCalledOnce();
    expect(createField).toHaveBeenCalledOnce();
    expect(setup.renderer.compile).toHaveBeenCalledOnce();
    expect(compileAsync).toHaveBeenCalledOnce();
    // One single-pixel warm-up draw per part (points, signals, lines), then the
    // scissor is off again and every part is visible.
    expect(setup.renderer.render).toHaveBeenCalledTimes(3);
    expect(setup.renderer.setScissor).toHaveBeenCalledWith(0, 0, 1, 1);
    expect(setup.renderer.setScissorTest).toHaveBeenLastCalledWith(false);
    expect(renderedField(setup.renderer).children.every((part) => part.visible)).toBe(true);
    controller.dispose();
    expect(setup.renderer.dispose).toHaveBeenCalledOnce();
  });

  it("releases the renderer and reports once when the field cannot be built", async () => {
    const setup = createSceneSetup();
    const error = new Error("field failed");

    await expect(
      createBackgroundSceneInSteps(setup.canvas, {
        ...setup.dependencies,
        createField: () => {
          throw error;
        },
        pause: () => Promise.resolve(),
      }),
    ).rejects.toThrow(error);

    expect(setup.renderer.dispose).toHaveBeenCalledOnce();
    expect(setup.onFailure).toHaveBeenCalledExactlyOnceWith(error);
  });
});

describe("software-drawn WebGL", () => {
  const rendererNamed = (name: string) =>
    ({
      getContext: () => ({
        RENDERER: 0x1f01,
        getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 0x9246 }),
        getParameter: (parameter: number) => (parameter === 0x9246 ? name : "WebKit WebGL"),
      }),
    }) as unknown as THREE.WebGLRenderer;

  it("recognises CPU renderers", () => {
    expect(
      isSoftwareRenderer(
        rendererNamed("ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)"),
      ),
    ).toBe(true);
    expect(isSoftwareRenderer(rendererNamed("llvmpipe (LLVM 15.0.7, 256 bits)"))).toBe(true);
    expect(isSoftwareRenderer(rendererNamed("ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)"))).toBe(false);
    expect(isSoftwareRenderer({} as THREE.WebGLRenderer)).toBe(false);
  });

  it("draws one still frame instead of animating, and redraws it on changes", () => {
    const setup = createSceneSetup();
    const controller = createBackgroundScene(setup.canvas, {
      ...setup.dependencies,
      drawsInSoftware: () => true,
    });
    controller.resize(800, 600, 1);
    expect(setup.renderer.render).not.toHaveBeenCalled();

    controller.start();
    expect(setup.dependencies.requestFrame).not.toHaveBeenCalled();
    expect(setup.renderer.render).toHaveBeenCalledTimes(1);

    controller.setTheme({
      background: "#ffffff",
      blendMode: "normal",
      particle: "#8a8a8a",
      signal: "#111111",
      connection: "#c2c2c2",
    });
    controller.resize(900, 600, 1);
    controller.setPointer(0.5, 0.5, 1);
    expect(setup.renderer.render).toHaveBeenCalledTimes(3);
    expect(setup.dependencies.requestFrame).not.toHaveBeenCalled();

    controller.stop();
    controller.resize(1000, 600, 1);
    expect(setup.renderer.render).toHaveBeenCalledTimes(3);
    controller.dispose();
  });

  it("animates as before on a GPU", () => {
    const setup = createSceneSetup();
    const controller = createBackgroundScene(setup.canvas, {
      ...setup.dependencies,
      drawsInSoftware: () => false,
    });
    controller.start();
    expect(setup.dependencies.requestFrame).toHaveBeenCalledOnce();
    controller.dispose();
  });
});
