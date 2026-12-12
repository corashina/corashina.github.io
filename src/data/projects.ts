import type { Locale } from "../i18n/locales";

export type ProjectMedia =
  | { kind: "image"; src: string; alt: string }
  | { kind: "video"; src: string; posterSrc: string; alt: string };

export type ProjectCategory = "commercial" | "personal";

export type Project = {
  slug: string;
  title: string;
  description: string;
  tools: readonly string[];
  date: string;
  startedAt: string;
  startedLabel: string;
  category: ProjectCategory;
  media: ProjectMedia;
  sourceUrl: string;
  /** Playable build, when there is one. */
  demoUrl?: string;
};

const projectData = [
  ["webgl-minecraft", "WebGL-Minecraft", "A voxel world in three.js with textured blocks and fog.", ["javascript", "three.js", "webgl"], "2018", "/portfolio/webgl-minecraft.mp4", "https://github.com/corashina/webgl-minecraft"],
  ["endless-city", "Endless-City", "An infinite low-poly city in three.js.", ["javascript", "three.js", "webgl"], "2018", "/portfolio/endless-city.mp4", "https://github.com/corashina/endless-city"],
  ["flappy-pixie", "Flappy-Pixie", "Side-scrolling browser game about a pixie dodging bamboo through a jungle, built in one week for a job interview task.", ["javascript", "three.js", "webgl"], "2018", "/portfolio/flappy-pixie.mp4", "https://github.com/corashina/flappy-pixie"],
  ["xelcode", "Xelcode", "Scanner-driven warehouse and manufacturing workflows integrated with Oracle JD Edwards E1.", ["react", "javascript", "java", "kotlin", "android", "zebra sdk", "honeywell sdk", "oracle jd edwards"], "2020–2026", "/portfolio/xelcode.mp4", "https://xelcode.com/product/"],
  ["icr", "Doc AI", "Document-AI interfaces for PDF handling, prompt configuration, analysis, and structured results.", ["c#", ".net", "azure functions", "azure sql", "gemini", "gcp", "react", "typescript"], "2025–2026", "/portfolio/doc_ai.mp4", "https://xelto.ai/en/live-demo"],
  ["workflow", "Workflow", "Approval and operational workflow modules for business-process handling.", ["react", "typescript", "c#", ".net"], "2024–2026", "/portfolio/workflow.mp4", "https://xelto.ai/en/live-demo"],
  ["holiday", "Holiday", "Employee leave administration workflows.", ["react", "typescript", "c#", ".net"], "2024–2026", "/portfolio/holiday.mp4", "https://xelto.ai/en/live-demo"],
  ["einvoicing", "eInvoicing", "E-invoicing interfaces for integration rules, document and log views, and PDF/XML workflows.", ["react", "typescript", "c#", ".net", "xslt", "ksef"], "2024–2026", "/portfolio/eInvoicing.mp4", "https://xelto.ai/en/live-demo"],
  ["xelapps", "XELapps", "Client and application setup modules for the Xelto platform.", ["react", "typescript", "react native", "expo", "android", "flutter"], "2024–2026", "/portfolio/xelapps.mp4", "https://xelto.ai/en/live-demo"],
  ["dont-sleep-with-the-fishes", "Don't Sleep With The Fishes", "Desktop-browser survival game about scavenging a sinking ship and managing a lifeboat while waiting for rescue.", ["typescript", "three.js", "webgl", "glsl"], "2026", "/portfolio/dont-sleep-with-the-fishes.mp4", "https://github.com/corashina/dont-sleep-with-the-fishes"],
  ["cosmic-sugar", "Cosmic Sugar", "Interactive Three.js particle simulation with sculptable push and pull forces.", ["typescript", "three.js", "webgl", "glsl"], "2026", "/portfolio/cosmic-sugar.mp4", "https://github.com/corashina/cosmic-sugar"],
  ["mibsi-cluster-bridge", "MIBSI Cluster Bridge", "Experimental tooling for Android Auto and CarPlay integration with Audi’s Virtual Cockpit, covering navigation bridging, installation packaging, and verification.", ["java", "python", "qnx", "android auto", "carplay"], "2026", "/portfolio/mibsi-cluster-bridge.mp4", "https://github.com/corashina/mibsi-cluster-bridge"],
] as const;

const projectMediaAlt: Record<string, string> = {
  "webgl-minecraft": "First-person view over block terrain in WebGL",
  "endless-city": "Looping low-poly WebGL city with traffic",
  "flappy-pixie": "Flappy-Pixie side-scrolling jungle game",
  xelcode: "Xelcode scanner workflow interface",
  icr: "Doc AI document analysis interface",
  workflow: "Workflow approval interface",
  holiday: "Holiday leave administration interface",
  einvoicing: "eInvoicing integration interface",
  xelapps: "XELapps configuration interface",
  "cosmic-sugar": "Cosmic Sugar particle simulation",
  "dont-sleep-with-the-fishes": "Don't Sleep With The Fishes survival game",
  "mibsi-cluster-bridge": "Illustrative studio render of a smartphone and digital instrument cluster displaying navigation",
};

const projectStartDates: Record<string, { startedAt: string; startedLabel: string }> = {
  "webgl-minecraft": { startedAt: "2018-04", startedLabel: "2018" },
  "endless-city": { startedAt: "2018-09", startedLabel: "2018" },
  "flappy-pixie": { startedAt: "2018-10", startedLabel: "2018" },
  xelcode: { startedAt: "2020", startedLabel: "2020–2026" },
  icr: { startedAt: "2025", startedLabel: "2025–2026" },
  workflow: { startedAt: "2024", startedLabel: "2024–2026" },
  holiday: { startedAt: "2024", startedLabel: "2024–2026" },
  einvoicing: { startedAt: "2024", startedLabel: "2024–2026" },
  xelapps: { startedAt: "2024", startedLabel: "2024–2026" },
  "cosmic-sugar": { startedAt: "2026", startedLabel: "2026" },
  "dont-sleep-with-the-fishes": { startedAt: "2026", startedLabel: "2026" },
  "mibsi-cluster-bridge": { startedAt: "2026", startedLabel: "2026" },
};

const projectDemos: Record<string, string> = {
  "dont-sleep-with-the-fishes": "https://dontsleepwiththefishes.pages.dev/",
};

/**
 * Old English paths that forward elsewhere (Polish twins follow): renamed
 * projects go to their new page, removed projects to their list, and the
 * removed articles to the work list.
 */
export const siteRedirects: Readonly<Record<string, string>> = {
  "works/the-long-drive": "works",
  "works/civio": "works",
  "works/particle-simulation": "works",
  "blog": "works",
  "blog/animating-particles-from-birth-time-in-glsl": "works",
  "blog/building-a-private-telegram-assistant": "works",
  "blog/building-a-social-feed-with-serverless-functions": "works",
  "blog/building-an-editable-voxel-world-in-the-browser": "works",
  "blog/building-configurable-approval-workflows": "works",
  "blog/building-document-ai-pdf-to-json": "works",
  "blog/building-dont-sleep-with-the-fishes": "works",
  "blog/building-einvoicing-operations-console": "works",
  "blog/building-flutter-webview-mobile-shell": "works",
  "blog/building-modular-expo-business-app": "works",
  "blog/building-n8n-jd-edwards-node": "works",
  "blog/building-xelapps-platform-shell": "works",
  "blog/calculating-leave-across-calendar-years": "works",
  "blog/connecting-industrial-scanners-to-a-web-app": "works",
  "blog/from-client-questionnaire-to-weekly-meal-plan": "works",
  "blog/generating-coordinate-grids-inside-country-borders": "works",
  "blog/implementing-a-stream-language-in-haskell": "works",
  "blog/recreating-the-long-drive-in-rust-and-webassembly": "works",
  "blog/rendering-invoice-xml-with-xslt": "works",
  "blog/reverse-engineering-mibsi-cluster-bridge": "works",
  "blog/sculpting-particles-with-persistent-forces": "works",
};

const projectCategories: Record<string, ProjectCategory> = {
  xelapps: "commercial",
  icr: "commercial",
  workflow: "commercial",
  holiday: "commercial",
  einvoicing: "commercial",
  xelcode: "commercial",
  "mibsi-cluster-bridge": "personal",
  "flappy-pixie": "personal",
  "endless-city": "personal",
  "webgl-minecraft": "personal",
  "cosmic-sugar": "personal",
  "dont-sleep-with-the-fishes": "personal",
};

export const projects: readonly Project[] = projectData.map(
  ([slug, title, description, tools, date, src, sourceUrl]): Project => ({
    slug,
    title,
    description,
    tools,
    date,
    media: src.endsWith(".mp4")
      ? {
          kind: "video",
          src,
          posterSrc: src.replace(/\.mp4$/i, ".webp"),
          alt: projectMediaAlt[slug],
        }
      : {
          kind: "image",
          src,
          alt: projectMediaAlt[slug],
        },
    sourceUrl,
    category: projectCategories[slug],
    demoUrl: projectDemos[slug],
    ...projectStartDates[slug],
  }),
).sort((first, second) => second.startedAt.localeCompare(first.startedAt));

type ProjectSlug = (typeof projectData)[number][0];

/** Polish text for each project; titles, tools and links stay the same. */
const polishProjectText: Record<ProjectSlug, { description: string; alt: string }> = {
  "webgl-minecraft": {
    description: "Wokselowy świat w Three.js z teksturami bloków i mgłą.",
    alt: "Widok z perspektywy pierwszej osoby na świat z bloków",
  },
  "endless-city": {
    description: "Nieskończone miasto low-poly w Three.js.",
    alt: "Zapętlone miasto low-poly z ruchem ulicznym w WebGL",
  },
  "flappy-pixie": {
    description: "Gra przeglądarkowa z przewijanym ekranem: wróżka leci przez dżunglę i omija bambusy. Zrobiłem ją w tydzień jako zadanie rekrutacyjne.",
    alt: "Flappy-Pixie: wróżka leci przez dżunglę na przewijanym ekranie",
  },
  xelcode: {
    description: "Aplikacja na skanery do procesów magazynowych i produkcyjnych, zintegrowana z Oracle JD Edwards E1.",
    alt: "Interfejs Xelcode do pracy ze skanerem",
  },
  icr: {
    description: "Interfejs Document AI: wczytywanie plików PDF, konfiguracja promptów, analiza dokumentów i wyniki w uporządkowanej formie.",
    alt: "Interfejs Doc AI do analizy dokumentów",
  },
  workflow: {
    description: "Obieg akceptacji i zadań w firmie.",
    alt: "Interfejs akceptacji w Workflow",
  },
  holiday: {
    description: "Wnioski urlopowe i ewidencja urlopów pracowników.",
    alt: "Interfejs Holiday do zarządzania urlopami",
  },
  einvoicing: {
    description: "E-faktury w KSeF: reguły integracji, podgląd dokumentów i logów, obsługa PDF i XML.",
    alt: "Interfejs integracji eInvoicing",
  },
  xelapps: {
    description: "Moduły do zakładania klientów i konfiguracji aplikacji na platformie Xelto.",
    alt: "Interfejs konfiguracji XELapps",
  },
  "dont-sleep-with-the-fishes": {
    description: "Survival w przeglądarce na komputery. Przeszukujesz tonący statek i dbasz o szalupę, dopóki nie nadejdzie ratunek.",
    alt: "Gra survivalowa Don't Sleep With The Fishes",
  },
  "cosmic-sugar": {
    description: "Interaktywna symulacja cząstek w Three.js. Siłami przyciągania i odpychania można rzeźbić z cząstek kształty.",
    alt: "Symulacja cząstek Cosmic Sugar",
  },
  "mibsi-cluster-bridge": {
    description: "Eksperymentalne narzędzia, które łączą Android Auto i CarPlay z Audi Virtual Cockpit. Obejmują przesyłanie nawigacji na zegary, pakiet instalacyjny i weryfikację.",
    alt: "Poglądowa wizualizacja smartfona i cyfrowych zegarów z nawigacją",
  },
};

/** Returns the project with its text in the given language. */
export const localizeProject = (project: Project, locale: Locale): Project => {
  if (locale === "en") return project;
  const text = polishProjectText[project.slug as ProjectSlug];
  if (!text) return project;
  return {
    ...project,
    description: text.description,
    media: { ...project.media, alt: text.alt },
  };
};

export const getProjectBySlug = (slug: string): Project | undefined =>
  projects.find((project) => project.slug === slug);
