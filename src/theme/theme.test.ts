import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTheme, readInitialTheme, watchSystemTheme } from "./theme";

const stubSystem = (prefersLight: boolean) => {
  const listeners: Array<() => void> = [];
  const query = {
    matches: prefersLight,
    addEventListener: (_type: string, listener: () => void) => listeners.push(listener),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal("matchMedia", vi.fn().mockReturnValue(query));
  return { query, listeners };
};

describe("theme", () => {
  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it("switches between light and dark", () => {
    expect(nextTheme("light")).toBe("dark");
    expect(nextTheme("dark")).toBe("light");
  });

  it("follows the system until the visitor saves a pick", () => {
    stubSystem(true);
    expect(readInitialTheme()).toBe("light");
    localStorage.setItem("theme", "dark");
    expect(readInitialTheme()).toBe("dark");
  });

  it("ignores an unknown saved value", () => {
    stubSystem(false);
    localStorage.setItem("theme", "white");
    expect(readInitialTheme()).toBe("dark");
    localStorage.setItem("theme", "blue");
    expect(readInitialTheme()).toBe("dark");
  });

  it("reports system changes", () => {
    const { query, listeners } = stubSystem(false);
    const onChange = vi.fn();
    const stop = watchSystemTheme(onChange);
    query.matches = true;
    listeners.forEach((listener) => listener());
    expect(onChange).toHaveBeenCalledWith("light");
    stop();
    expect(query.removeEventListener).toHaveBeenCalled();
  });
});
