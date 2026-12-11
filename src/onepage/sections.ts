/** The one-page layout's sections, in scroll order, and the old route each replaces. */
export const sections = [
  { id: "home", path: "/", navKey: "home" },
  { id: "work", path: "/works", navKey: "work" },
  { id: "contact", path: "/contact", navKey: "contact" },
] as const;

export type SectionId = (typeof sections)[number]["id"];

export const sectionForPath = (pagePath: string): SectionId =>
  sections.find((section) => section.path === pagePath)?.id ?? "home";

/** Scrolls to a section, leaving room for the sticky navigation bar (CSS scroll-margin-top). */
export const scrollToSection = (id: SectionId, behavior: ScrollBehavior = "smooth"): void => {
  if (id === "home") {
    window.scrollTo({ top: 0, behavior });
    return;
  }
  document.getElementById(id)?.scrollIntoView({ behavior, block: "start" });
};
