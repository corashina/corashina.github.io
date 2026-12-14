// Interface text in English and Polish. Shared by the app and by the build step
// (scripts/create-route-pages.mjs), so keep runtime imports out of this file.
import type { Locale } from "./locales";

const en = {
  nav: {
    label: "Primary navigation",
    home: "Home",
  },
  theme: {
    toDark: "Switch to dark theme",
    toLight: "Switch to light theme",
  },
  language: {
    /** Shown on English pages: the switch to Polish. */
    switchLabel: "Polska wersja",
    switchText: "PL",
  },
  home: {
    title: "About me",
    intro: ["Hi, I'm Tomasz Zieliński. I like to build stuff and I also like AI."],
  },
  works: {
    title: "Work",
    commercial: "commercial",
    personal: "personal",
    productLink: "link",
    githubLink: "github",
    playLink: "play",
    closeLabel: "Close",
  },
  contact: {
    linksLabel: "Contact links",
    cv: "cv",
    /** The CV file in this language. */
    cvHref: "/tomasz_zielinski.pdf",
    /** Shown under the mail icon after the address is copied. */
    emailCopied: "Copied",
  },
  notFound: {
    title: "404",
    subtitle: "not found",
    body: "Sorry. This page does not exist.",
  },
  meta: {
    /** The name as written in this language. */
    name: "Tomasz Zielinski",
    homeTitle: "Tomasz Zielinski · React, TypeScript, .NET",
    homeDescription:
      "Six years at Xelto: React, TypeScript and .NET products for warehouse scanning, approval workflows, KSeF e-invoicing and document AI.",
    worksTitle: "Work",
    worksDescription:
      "Commercial products and personal projects by Tomasz Zielinski.",
    contactTitle: "Contact",
    contactDescription: "Contact Tomasz Zielinski: email, CV, LinkedIn and GitHub.",
    notFoundTitle: "Page not found",
    shareImageAlt: "Tomasz Zielinski: React, TypeScript, .NET",
  },
};

type Widen<T> = { [K in keyof T]: T[K] extends string ? string : T[K] extends readonly string[] ? readonly string[] : Widen<T[K]> };
export type Messages = Widen<typeof en>;

const pl: Messages = {
  nav: {
    label: "Nawigacja główna",
    home: "Strona główna",
  },
  theme: {
    toDark: "Włącz ciemny motyw",
    toLight: "Włącz jasny motyw",
  },
  language: {
    switchLabel: "English version",
    switchText: "EN",
  },
  home: {
    title: "O mnie",
    intro: ["Cześć, jestem Tomasz Zieliński. Lubię tworzyć różne rzeczy i interesuję się AI."],
  },
  works: {
    title: "Projekty",
    commercial: "komercyjne",
    personal: "własne",
    productLink: "link",
    githubLink: "github",
    playLink: "zagraj",
    closeLabel: "Zamknij",
  },
  contact: {
    linksLabel: "Kontakt",
    cv: "cv",
    cvHref: "/tomasz_zielinski_pl.pdf",
    emailCopied: "Skopiowano",
  },
  notFound: {
    title: "404",
    subtitle: "nie znaleziono",
    body: "Nie ma takiej strony.",
  },
  meta: {
    name: "Tomasz Zieliński",
    homeTitle: "Tomasz Zieliński · React, TypeScript, .NET",
    homeDescription:
      "Od sześciu lat w Xelto tworzę w React, TypeScript i .NET aplikacje do obsługi magazynu, obiegu akceptacji, e-faktur w KSeF i analizy dokumentów przez AI.",
    worksTitle: "Projekty",
    worksDescription:
      "Produkty komercyjne i projekty własne Tomasza Zielińskiego.",
    contactTitle: "Kontakt",
    contactDescription: "Kontakt z Tomaszem Zielińskim: e-mail, CV, LinkedIn i GitHub.",
    notFoundTitle: "Nie znaleziono strony",
    shareImageAlt: "Tomasz Zieliński: React, TypeScript, .NET",
  },
};

const dictionaries: Record<Locale, Messages> = { en, pl };

export const messagesFor = (locale: Locale): Messages => dictionaries[locale];
