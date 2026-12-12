import type { ReactNode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";

/**
 * The build writes each page into #root four times, one copy per language and
 * theme ("en-dark", "pl-light", ...); CSS shows the visitor's one before the
 * script runs. Returns that copy and drops the others.
 */
export function takePrerenderedCopy(root: HTMLElement, key: string): HTMLElement | null {
  const copies = [...root.querySelectorAll<HTMLElement>(":scope > [data-prerender]")];
  const match = copies.find((copy) => copy.dataset.prerender === key) ?? null;
  if (match) {
    copies.forEach((copy) => {
      if (copy !== match) copy.remove();
    });
  }
  return match;
}

/**
 * Takes over the visitor's prerendered copy in place (hydration), so the text
 * on screen is kept rather than drawn again. Without one (dev server, or an
 * unexpected language/theme), renders from scratch.
 */
export function mountApp(root: HTMLElement, key: string, app: ReactNode): void {
  const copy = takePrerenderedCopy(root, key);
  if (copy) {
    // The copy-picking CSS keys on the language and theme at load; once the
    // app owns the page, switching either must not hide it.
    copy.removeAttribute("data-prerender");
    copy.style.display = "contents";
    hydrateRoot(copy, app);
    return;
  }
  createRoot(root).render(app);
}
