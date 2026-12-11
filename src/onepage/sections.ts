import { getProjectBySlug } from "../data/projects";

/** The one-page layout's sections, in scroll order, and the old route each replaces. */
export const sections = [
  { id: "home", path: "/", navKey: "home" },
  { id: "work", path: "/works", navKey: "work" },
  // Contact sits at the end of the page but has no menu link.
  { id: "contact", path: "/contact", navKey: null },
] as const;

export type SectionId = (typeof sections)[number]["id"];

export type OnePageLocation = { section: SectionId; slug?: string };

/**
 * Reads a path without its language prefix: "/", "/works", "/contact" and
 * "/works/<project>" are all the one page. Anything else is not.
 */
export const parseOnePagePath = (pagePath: string): OnePageLocation | null => {
  const parts = pagePath.split("/").filter(Boolean);
  if (parts.length === 0) return { section: "home" };
  if (parts.length === 1 && parts[0] === "works") return { section: "work" };
  if (parts.length === 1 && parts[0] === "contact") return { section: "contact" };
  if (parts.length === 2 && parts[0] === "works" && getProjectBySlug(parts[1])) {
    return { section: "work", slug: parts[1] };
  }
  return null;
};

export const sectionPath = (id: SectionId): string =>
  sections.find((section) => section.id === id)?.path ?? "/";

/** Scrolls to a section, leaving room for the sticky navigation bar (CSS scroll-margin-top). */
export const scrollToSection = (id: SectionId, behavior: ScrollBehavior = "smooth"): void => {
  if (id === "home") {
    window.scrollTo({ top: 0, behavior });
    return;
  }
  document.getElementById(id)?.scrollIntoView({ behavior, block: "start" });
};
