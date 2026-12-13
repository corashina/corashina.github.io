// Text for the slop edition's reviews, coin, popups and AI project names.
import type { Locale } from "../i18n/locales";

type Testimonial = { name: string; role: string; avatar: string; quote: string };

type ExtrasText = {
  testimonialsTitle: string;
  testimonialsNote: string;
  starsLabel: string;
  verified: string;
  previous: string;
  next: string;
  testimonials: Testimonial[];
  coinTitle: string;
  coinStats: string[];
  mint: string;
  minting: string;
  minted: (token: string) => string;
  mintAgain: string;
  coinNote: string;
  installTitle: string;
  installAgain: string[];
  installBody: string;
  install: string;
  notNow: string;
  installing: string;
  installStuck: string;
  recruitersTitle: (count: number) => string;
  recruitersBody: (metres: number) => string;
  recruitersConnect: string;
  recruitersRun: string;
  typing: string;
  typingGaveUp: string;
  suffixWords: string[];
  suffixEnd: string;
};

const en: ExtrasText = {
  testimonialsTitle: "⭐ 100% REAL TESTIMONIALS ⭐",
  testimonialsNote: "*Testimonials hallucinated by a large language model. Any resemblance to real people is a bug.",
  starsLabel: "6 out of 5 stars",
  verified: "Verified human",
  previous: "Previous review",
  next: "Next review",
  testimonials: [
    { name: "Your Mom", role: "Head of Being Proud", avatar: "👩", quote: "He finally made a website. I printed it and put it on the fridge." },
    { name: "ChatGPT itself", role: "Large Language Model", avatar: "🤖", quote: "As an AI language model, I cannot hire people. But if I could, I would hire Tomasz twice." },
    { name: "Kevin, Senior Dev", role: "15 years of experience, 14 of them in meetings", avatar: "🧔", quote: "Reviewed his pull request. Approved it before it loaded. No regrets." },
    { name: "The TypeScript Compiler", role: "Strict mode enjoyer", avatar: "🧩", quote: "0 errors. 0 warnings. I have never felt this way about anyone." },
    { name: "Grandma Halina", role: "Pierogi Architect", avatar: "👵", quote: "I don't know what a React is, but he fixed my printer, so he is the best programmer in Poland." },
    { name: "A Recruiter (probably)", role: "Talent Acquisition Ninja", avatar: "🥷", quote: "I sent him 47 InMails. He answered one. Most responsive candidate this year." },
    { name: "His Cat", role: "Keyboard QA", avatar: "🐈", quote: "sdfghjkl;;;;;;;;; 10/10 would sit on this laptop again" },
  ],
  coinTitle: "🚀 $TOMASZ COIN • LIVE 🚀",
  coinStats: ["24h: ONLY UP 📈", "Market cap: 1 career", "Holders: 3 (one is mom)"],
  mint: "💎 MINT YOUR CV AS NFT 💎",
  minting: "⛏️ Minting on the blockchain...",
  minted: (token) => `✅ CV minted as NFT #${token}. Gas fee: 3 pierogi. Value: priceless.`,
  mintAgain: "Mint again",
  coinNote: "*Not financial advice. Not a coin. Not even a chart, really.",
  installTitle: "💻 Install TomaszOS?",
  installAgain: ["💻 Install TomaszOS? Please?", "💻 Are you SURE you don't want TomaszOS?", "😢 TomaszOS misses you already", "🙏 Last chance (it isn't) for TomaszOS"],
  installBody: "Adds Tomasz to your home screen, your taskbar and your dreams. Requires 0 MB and 100% commitment.",
  install: "Install",
  notNow: "Not now",
  installing: "Installing TomaszOS...",
  installStuck: "99% • Installing the last 1% (estimated: forever)",
  recruitersTitle: (count) => `📍 ${count} recruiters near you`,
  recruitersBody: (metres) => (metres > 1 ? `The closest one is ${metres} m away and approaching fast.` : "They are behind you. Don't turn around."),
  recruitersConnect: "Connect",
  recruitersRun: "Run",
  typing: "Tomasz is typing",
  typingGaveUp: "Tomasz deleted his message. It was too powerful.",
  suffixWords: ["Pro", "Max", "Ultra", "Turbo", "Quantum", "GPT-7", "365", "X", "Infinity", "Deluxe", "Enterprise", "Plus+", "Neo", "Omega"],
  suffixEnd: "AI Edition 2027",
};

const pl: ExtrasText = {
  testimonialsTitle: "⭐ OPINIE W 100% PRAWDZIWE ⭐",
  testimonialsNote: "*Opinie zhalucynowane przez duży model językowy. Wszelkie podobieństwo do prawdziwych osób to błąd.",
  starsLabel: "6 na 5 gwiazdek",
  verified: "Zweryfikowany człowiek",
  previous: "Poprzednia opinia",
  next: "Następna opinia",
  testimonials: [
    { name: "Twoja Mama", role: "Dyrektorka ds. Bycia Dumną", avatar: "👩", quote: "W końcu zrobił stronę. Wydrukowałam ją i powiesiłam na lodówce." },
    { name: "Sam ChatGPT", role: "Duży model językowy", avatar: "🤖", quote: "Jako model językowy nie mogę nikogo zatrudnić. Ale gdybym mógł, zatrudniłbym Tomasza dwa razy." },
    { name: "Kevin, Senior Dev", role: "15 lat doświadczenia, w tym 14 na spotkaniach", avatar: "🧔", quote: "Przejrzałem jego pull request. Zatwierdziłem, zanim się załadował. Nie żałuję." },
    { name: "Kompilator TypeScriptu", role: "Fan trybu strict", avatar: "🧩", quote: "0 błędów. 0 ostrzeżeń. Nikt jeszcze tak na mnie nie działał." },
    { name: "Babcia Halina", role: "Architektka Pierogów", avatar: "👵", quote: "Nie wiem, co to ten React, ale naprawił mi drukarkę, więc jest najlepszym programistą w Polsce." },
    { name: "Rekruterka (chyba)", role: "Talent Acquisition Ninja", avatar: "🥷", quote: "Wysłałam mu 47 wiadomości na LinkedInie. Odpisał na jedną. Najbardziej responsywny kandydat roku." },
    { name: "Jego Kot", role: "Tester klawiatury", avatar: "🐈", quote: "sdfghjkl;;;;;;;;; 10/10 znowu bym usiadł na tym laptopie" },
  ],
  coinTitle: "🚀 $TOMASZ COIN • NA ŻYWO 🚀",
  coinStats: ["24h: TYLKO W GÓRĘ 📈", "Kapitalizacja: 1 kariera", "Posiadacze: 3 (w tym mama)"],
  mint: "💎 WYBIJ SWOJE CV JAKO NFT 💎",
  minting: "⛏️ Wybijanie na blockchainie...",
  minted: (token) => `✅ CV wybite jako NFT #${token}. Opłata gas: 3 pierogi. Wartość: bezcenna.`,
  mintAgain: "Wybij jeszcze raz",
  coinNote: "*To nie porada inwestycyjna. To nie moneta. To właściwie nawet nie wykres.",
  installTitle: "💻 Zainstalować TomaszOS?",
  installAgain: ["💻 Zainstalować TomaszOS? Proszę?", "💻 Na PEWNO nie chcesz TomaszOS?", "😢 TomaszOS już za Tobą tęskni", "🙏 Ostatnia szansa (nie) na TomaszOS"],
  installBody: "Dodaje Tomasza do ekranu głównego, paska zadań i Twoich snów. Wymaga 0 MB i 100% zaangażowania.",
  install: "Zainstaluj",
  notNow: "Nie teraz",
  installing: "Instalowanie TomaszOS...",
  installStuck: "99% • Instalowanie ostatniego 1% (szacowany czas: zawsze)",
  recruitersTitle: (count) => `📍 Rekruterzy w pobliżu: ${count}`,
  recruitersBody: (metres) => (metres > 1 ? `Najbliższy jest ${metres} m od Ciebie i szybko się zbliża.` : "Stoją za Tobą. Nie odwracaj się."),
  recruitersConnect: "Połącz",
  recruitersRun: "Uciekaj",
  typing: "Tomasz pisze",
  typingGaveUp: "Tomasz usunął wiadomość. Była zbyt potężna.",
  suffixWords: ["Pro", "Max", "Ultra", "Turbo", "Quantum", "GPT-7", "365", "X", "Infinity", "Deluxe", "Enterprise", "Plus+", "Neo", "Omega"],
  suffixEnd: "Edycja AI 2027",
};

export const extrasText = (locale: Locale): ExtrasText => (locale === "pl" ? pl : en);

/** A fixed, made-up suffix for a project title, the same on every render. */
export function aiSuffix(slug: string, locale: Locale): string {
  const t = extrasText(locale);
  let hash = 7;
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const words = [0, 1, 2].map((i) => t.suffixWords[(hash >>> (i * 5)) % t.suffixWords.length]);
  return `™ ${[...new Set(words)].join(" ")} ${t.suffixEnd}`;
}

const MARKS = Array.from({ length: 0x36f - 0x300 + 1 }, (_, i) => String.fromCharCode(0x300 + i));

/** Piles combining marks on every letter. */
export function zalgo(text: string): string {
  return Array.from(text)
    .map((char) => {
      if (char.trim() === "") return char;
      let out = char;
      const count = 3 + Math.floor(Math.random() * 6);
      for (let i = 0; i < count; i += 1) out += MARKS[Math.floor(Math.random() * MARKS.length)];
      return out;
    })
    .join("");
}
