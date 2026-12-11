import { useEffect, useState } from "react";
import { sections, type SectionId } from "./sections";

/**
 * Which section the reader is looking at: the last one whose top has passed a
 * line a third of the way down the screen; at the very bottom, the last section.
 * Null until the page has scrolled at least once with the sections on screen,
 * so a fresh load of /works is not mistaken for Home before it scrolls there.
 */
export const useActiveSection = (enabled: boolean): SectionId | null => {
  const [active, setActive] = useState<SectionId | null>(null);

  useEffect(() => {
    if (!enabled) {
      setActive(null);
      return;
    }
    let frame = 0;
    const update = (): void => {
      frame = 0;
      if (!document.getElementById("work")) return;
      const line = window.innerHeight / 3;
      let current: SectionId = "home";
      for (const { id } of sections) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= line) current = id;
      }
      const atBottom =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atBottom) current = sections[sections.length - 1].id;
      setActive(current);
    };
    const onScroll = (): void => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [enabled]);

  return active;
};
