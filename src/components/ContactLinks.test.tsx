import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContactLinks } from "./ContactLinks";

const setPointer = (fine: boolean): void => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: fine }) as unknown as typeof window.matchMedia;
};

const setClipboard = (writeText: (text: string) => Promise<void>): void => {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
};

const mailLink = (): HTMLElement => screen.getByRole("link", { name: "corashina@gmail.com" });

describe("ContactLinks mail icon", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("copies the address and shows a short note with a mouse", async () => {
    vi.useFakeTimers();
    setPointer(true);
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    render(<ContactLinks />);

    const clicked = fireEvent.click(mailLink());
    await act(async () => {
      await Promise.resolve();
    });

    expect(clicked).toBe(false);
    expect(writeText).toHaveBeenCalledWith("corashina@gmail.com");
    expect(screen.getByRole("status")).toHaveTextContent("Copied");

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("keeps the mailto link on touch devices", () => {
    setPointer(false);
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    render(<ContactLinks />);

    expect(mailLink()).toHaveAttribute("href", "mailto:corashina@gmail.com");
    expect(fireEvent.click(mailLink())).toBe(true);
    expect(writeText).not.toHaveBeenCalled();
  });
});
