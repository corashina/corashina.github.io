import { useEffect, useState } from "react";
import { sections, type SectionId } from "./sections";

/**
 * Which section the reader is looking at: the last one whose top has passed a
 * line a third of the way down the screen. At the very bottom, the last section.
 */
export const useActiveSection = (enabled: boolean): SectionId => {
  const [active, setActive] = useState<SectionId>("home");

  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const update = (): void => {
      frame = 0;
      const line = window.innerHeight / 3;
      let current: SectionId = "home";
      for (const { id } of sections) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= line) current = id;
      }
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atBottom) current = sections[sections.length - 1].id;
      setActive(current);
    };
    const onScroll = (): void => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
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
