// Interface text in English and Polish. Shared by the app and by the build step
// (scripts/create-route-pages.mjs), so keep runtime imports out of this file.
import type { Locale } from "./locales";

const en = {
  nav: {
    label: "Primary navigation",
    home: "Home",
    work: "Work",
    contact: "Contact",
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
    intro: [
      "My name is Tomasz Zielinski. I'm a developer in Poznań and a Computer Science graduate from the University of Southampton, six years into building software for businesses, both on-premises and in the cloud. I work on everything from React to .NET services. I also have hands-on experience in logistics, building warehouse scanner apps integrated with the company's ERP system.",
      "At home it's browser games and 3D graphics. AI takes up a lot of my attention, as a feature in the software I ship and as a tool I code with every day. Away from the desk you'll usually find me at the gym or on the tennis court.",
    ],
  },
  works: {
    title: "Work",
    commercial: "commercial",
    personal: "personal",
    productLink: "Product overview →",
    githubLink: "github →",
    playLink: "play →",
    closeLabel: "Close",
  },
  contact: {
    title: "Contact",
    findMe: "find me",
    linksLabel: "Contact links",
    cv: "cv",
    /** The CV file in this language. */
    cvHref: "/tomasz_zielinski.pdf",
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
    label: "Główna nawigacja",
    home: "Start",
    work: "Projekty",
    contact: "Kontakt",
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
    intro: [
      "Nazywam się Tomasz Zieliński. Jestem programistą z Poznania i absolwentem informatyki na University of Southampton. Od sześciu lat tworzę oprogramowanie dla firm, zarówno on-premise, jak i w chmurze. Pracuję na każdym poziomie, od Reacta po serwisy w .NET. Mam też praktyczne doświadczenie w logistyce: budowałem aplikacje na skanery magazynowe zintegrowane z systemem ERP firmy.",
      "W domu robię gry przeglądarkowe i grafikę 3D. Dużo uwagi poświęcam AI, zarówno jako funkcji w oprogramowaniu, które dostarczam, jak i narzędziu, z którym codziennie programuję. Z dala od biurka najczęściej można mnie spotkać na siłowni albo na korcie tenisowym.",
    ],
  },
  works: {
    title: "Projekty",
    commercial: "komercyjne",
    personal: "własne",
    productLink: "Opis produktu →",
    githubLink: "github →",
    playLink: "zagraj →",
    closeLabel: "Zamknij",
  },
  contact: {
    title: "Kontakt",
    findMe: "znajdź mnie",
    linksLabel: "Linki kontaktowe",
    cv: "cv",
    cvHref: "/tomasz_zielinski_pl.pdf",
  },
  notFound: {
    title: "404",
    subtitle: "nie znaleziono",
    body: "Ta strona nie istnieje.",
  },
  meta: {
    name: "Tomasz Zieliński",
    homeTitle: "Tomasz Zieliński · React, TypeScript, .NET",
    homeDescription:
      "Sześć lat w Xelto: React, TypeScript i .NET. Skanowanie magazynowe, obieg akceptacji, e-faktury w KSeF i AI do analizy dokumentów.",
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
