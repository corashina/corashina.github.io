// Text for the slop edition: banners, toasts, chat replies and the "AI-enhance" rewrite.
import type { Locale } from "../i18n/locales";

type SlopText = {
  tickerTop: string[];
  tickerBottom: string[];
  heroKicker: string;
  heroTitle: string;
  heroSub: string;
  seals: string[];
  live: string;
  viewers: string;
  toasts: string[];
  enhance: string;
  enhancing: string;
  cookieTitle: string;
  cookieBody: string;
  cookieAccept: string;
  cookieAcceptMore: string;
  trendingTitle: string;
  trending: string[];
  camLabel: string;
  camAlert: string;
  chatTitle: string;
  chatStatus: string;
  chatPlaceholder: string;
  chatSend: string;
  chatOpen: string;
  chatGreeting: string;
  mute: string;
  unmute: string;
  konami: string;
  enhancePrefixes: string[];
  enhanceInserts: string[];
  enhanceSuffixes: string[];
  replies: { keys: string[]; answers: string[] }[];
  fallback: string[];
};

const en: SlopText = {
  tickerTop: [
    "INEVITABILITY",
    "SLOP",
    "SINGULARITY 2027",
    "TOMASZ TOMASZ TOMASZ ZIELINSKI",
    "HIRE NOW OR REGRET FOREVER",
    "10000% REAL DEVELOPER",
    "AI-POWERED HUMAN",
    "CERTIFIED BY THE ALGORITHM",
  ],
  tickerBottom: [
    "🔥 BREAKING: DEVELOPER SPOTTED WRITING CODE",
    "⚡ REACT • TYPESCRIPT • .NET • VIBES",
    "🚨 RECRUITERS HATE THIS ONE TRICK",
    "💎 PREMIUM PORTFOLIO EXPERIENCE™",
    "🤖 NOW WITH 400% MORE AI",
    "📈 STONKS",
  ],
  heroKicker: "✨ THE OFFICIAL ✨",
  heroTitle: "TOMASZ TOMASZ TOMASZ ZIELIŃSKI",
  heroSub: "GLOBAL DEVELOPER PHENOMENON™ • TRIPLE T EDITION",
  seals: ["CERTIFIED 10000% REAL", "OFFICIAL SEAL OF HIREABILITY", "SLOP CERTIFIED ∞", "2027 INEVITABILITY SEAL"],
  live: "LIVE",
  viewers: "watching now",
  toasts: [
    "🔥 A recruiter in Warsaw just downloaded the CV",
    "💼 Someone in Kraków is typing a job offer...",
    "🚀 3 CTOs are looking at this page right now",
    "⭐ Tomasz just fixed a bug while you were reading this",
    "🤑 A startup offered equity. Tomasz is thinking about it",
    "📞 HR from Poznań wants to schedule a call",
    "🧠 AI detected: 99.7% match with your job offer",
    "🏆 Tomasz was named Developer of the Second",
    "🍗 Someone just ordered a bucket of commits",
  ],
  enhance: "✨ AI-enhance",
  enhancing: "🤖 enhancing...",
  cookieTitle: "🍪 We value your privacy (we don't)",
  cookieBody:
    "This site uses 100% of your cookies, 50% of your RAM and all of your attention. By scrolling you agree to hire Tomasz.",
  cookieAccept: "Accept all",
  cookieAcceptMore: "Accept even more",
  trendingTitle: "📈 Trending",
  trending: ["#TomaszTomaszTomasz", "#HireTomasz", "#Slop2027", "#ReactButMore", "#Inevitability"],
  camLabel: "CAM 01 • 03:33 AM",
  camAlert: "DEVELOPER DETECTED",
  chatTitle: "TomaszGPT Ultra Max",
  chatStatus: "online • sentient • hireable",
  chatPlaceholder: "Ask the AI anything...",
  chatSend: "Send",
  chatOpen: "💬 Chat with AI",
  chatGreeting:
    "Hiii!!! 👋 I am TomaszGPT Ultra Max, the most advanced AI ever trained on one (1) developer. Ask me anything!!! 🚀✨",
  mute: "🔊 Sound on",
  unmute: "🔇 Sound off",
  konami: "🚨 MAXIMUM SLOP MODE ACTIVATED 🚨",
  enhancePrefixes: [
    "In today's fast-paced digital landscape,",
    "Leveraging cutting-edge synergy,",
    "As a visionary thought leader,",
    "Powered by next-generation AI,",
  ],
  enhanceInserts: ["🚀", "✨", "(game-changing)", "💯", "(blockchain-ready)", "🔥", "(AI-native)", "(10x)"],
  enhanceSuffixes: [
    "This is not just a developer. This is a movement. 🙌",
    "Agree? 👇 Repost to help a recruiter in your network. ♻️",
    "Let that sink in. 🤯",
    "The future is now, old man. 🔮",
  ],
  replies: [
    {
      keys: ["hi", "hello", "hey", "yo", "sup"],
      answers: ["HELLO HUMAN 👋✨ Have you considered hiring Tomasz today?", "Hiii!!! 🥰 I was waiting for you. Tomasz is available."],
    },
    {
      keys: ["react", "typescript", "frontend", "front"],
      answers: [
        "React? Tomasz IS React. ⚛️ Every component he writes renders twice out of respect.",
        "TypeScript detected 🧠 Tomasz types so strictly that `any` is afraid of him.",
      ],
    },
    {
      keys: [".net", "dotnet", "c#", "backend", "azure"],
      answers: ["C# 🎹 .NET 🌐 Azure ☁️ Tomasz speaks fluent enterprise. Six years of it. Certified real."],
    },
    {
      keys: ["hire", "job", "salary", "offer", "work", "recruit"],
      answers: [
        "YES 🙌 The answer is yes. Whatever the question was, hire Tomasz. 💼🚀",
        "Processing offer... 🤖 Calculating... 💹 Result: you should send it to Tomasz right now.",
      ],
    },
    {
      keys: ["cv", "resume", "pdf"],
      answers: ["The CV is in the top bar 📄 It is 10000% real and certified by the Triple T Council. ✅"],
    },
    {
      keys: ["ai", "gpt", "claude", "llm"],
      answers: ["I am the AI. 🤖 Tomasz builds AI features AND codes with AI every day. We are basically coworkers. 🤝"],
    },
    {
      keys: ["game", "three", "3d", "webgl"],
      answers: ["Browser games and 3D graphics 🎮 Tomasz renders more triangles before breakfast than you do all year. 🔺🔺🔺"],
    },
    {
      keys: ["gym", "tennis", "sport"],
      answers: ["💪 Tomasz lifts. 🎾 Tomasz serves. Tomasz deploys. All at once. Inevitability."],
    },
    {
      keys: ["kfc", "chicken", "sahur", "tung"],
      answers: ["TUNG TUNG TUNG 🥁🥁🥁 Do not ask about the chicken. 🍗"],
    },
  ],
  fallback: [
    "Great question!!! 🤩 The answer is: hire Tomasz. ✨",
    "As an AI language model, I am legally required to say Tomasz is amazing. 🤖💯",
    "Hmm 🤔 Let me think... Done. Tomasz. The answer is always Tomasz.",
    "I didn't understand that, but I did understand that you should send Tomasz an email. 📧",
    "🚨 SLOP OVERFLOW 🚨 Please try again after hiring Tomasz.",
  ],
};

const pl: SlopText = {
  tickerTop: [
    "NIEUNIKNIONOŚĆ",
    "SLOP",
    "OSOBLIWOŚĆ 2027",
    "TOMASZ TOMASZ TOMASZ ZIELIŃSKI",
    "ZATRUDNIJ TERAZ ALBO ŻAŁUJ NA ZAWSZE",
    "PROGRAMISTA W 10000% PRAWDZIWY",
    "CZŁOWIEK NAPĘDZANY AI",
    "CERTYFIKOWANY PRZEZ ALGORYTM",
  ],
  tickerBottom: [
    "🔥 PILNE: PROGRAMISTA PRZYŁAPANY NA PISANIU KODU",
    "⚡ REACT • TYPESCRIPT • .NET • VIBE",
    "🚨 REKRUTERZY NIENAWIDZĄ TEJ SZTUCZKI",
    "💎 PORTFOLIO PREMIUM™",
    "🤖 TERAZ 400% WIĘCEJ AI",
    "📈 STONKS",
  ],
  heroKicker: "✨ OFICJALNY ✨",
  heroTitle: "TOMASZ TOMASZ TOMASZ ZIELIŃSKI",
  heroSub: "GLOBALNY FENOMEN PROGRAMOWANIA™ • EDYCJA TRIPLE T",
  seals: ["W 10000% PRAWDZIWY", "OFICJALNA PIECZĘĆ ZATRUDNIALNOŚCI", "SLOP CERTYFIKOWANY ∞", "PIECZĘĆ NIEUNIKNIONOŚCI 2027"],
  live: "NA ŻYWO",
  viewers: "ogląda teraz",
  toasts: [
    "🔥 Rekruterka z Warszawy właśnie pobrała CV",
    "💼 Ktoś z Krakowa pisze ofertę pracy...",
    "🚀 3 CTO oglądają teraz tę stronę",
    "⭐ Tomasz naprawił buga, kiedy to czytałeś",
    "🤑 Startup zaproponował udziały. Tomasz się zastanawia",
    "📞 HR z Poznania chce umówić rozmowę",
    "🧠 AI wykryło: 99,7% zgodności z Twoją ofertą",
    "🏆 Tomasz został Programistą Sekundy",
    "🍗 Ktoś właśnie zamówił kubełek commitów",
  ],
  enhance: "✨ Ulepsz AI",
  enhancing: "🤖 ulepszam...",
  cookieTitle: "🍪 Szanujemy Twoją prywatność (nie)",
  cookieBody:
    "Ta strona używa 100% Twoich ciasteczek, 50% Twojego RAM-u i całej Twojej uwagi. Przewijając, zgadzasz się zatrudnić Tomasza.",
  cookieAccept: "Akceptuj wszystko",
  cookieAcceptMore: "Akceptuj jeszcze bardziej",
  trendingTitle: "📈 Na czasie",
  trending: ["#TomaszTomaszTomasz", "#ZatrudnijTomasza", "#Slop2027", "#ReactAleBardziej", "#Nieuniknioność"],
  camLabel: "KAM 01 • 03:33",
  camAlert: "WYKRYTO PROGRAMISTĘ",
  chatTitle: "TomaszGPT Ultra Max",
  chatStatus: "online • świadomy • do zatrudnienia",
  chatPlaceholder: "Zapytaj AI o cokolwiek...",
  chatSend: "Wyślij",
  chatOpen: "💬 Czat z AI",
  chatGreeting:
    "Heeej!!! 👋 Jestem TomaszGPT Ultra Max, najbardziej zaawansowane AI wytrenowane na jednym (1) programiście. Pytaj o wszystko!!! 🚀✨",
  mute: "🔊 Dźwięk wł.",
  unmute: "🔇 Dźwięk wył.",
  konami: "🚨 TRYB MAKSYMALNEGO SLOPU WŁĄCZONY 🚨",
  enhancePrefixes: [
    "W dzisiejszym dynamicznym świecie cyfrowym",
    "Wykorzystując przełomową synergię,",
    "Jako wizjoner i lider myśli,",
    "Napędzany AI nowej generacji,",
  ],
  enhanceInserts: ["🚀", "✨", "(przełomowo)", "💯", "(gotowe na blockchain)", "🔥", "(natywnie AI)", "(10x)"],
  enhanceSuffixes: [
    "To nie jest zwykły programista. To jest ruch. 🙌",
    "Zgadzasz się? 👇 Udostępnij, żeby pomóc rekruterowi w Twojej sieci. ♻️",
    "Pozwól temu wybrzmieć. 🤯",
    "Przyszłość jest teraz, staruszku. 🔮",
  ],
  replies: [
    {
      keys: ["cześć", "czesc", "hej", "siema", "elo", "dzień dobry", "hi"],
      answers: ["WITAJ CZŁOWIEKU 👋✨ Czy rozważałeś dziś zatrudnienie Tomasza?", "Heeej!!! 🥰 Czekałem na Ciebie. Tomasz jest dostępny."],
    },
    {
      keys: ["react", "typescript", "frontend", "front"],
      answers: [
        "React? Tomasz TO React. ⚛️ Każdy jego komponent renderuje się dwa razy z szacunku.",
        "Wykryto TypeScript 🧠 Tomasz typuje tak ściśle, że `any` się go boi.",
      ],
    },
    {
      keys: [".net", "dotnet", "c#", "backend", "azure"],
      answers: ["C# 🎹 .NET 🌐 Azure ☁️ Tomasz mówi płynnie po korporacyjnemu. Sześć lat. Potwierdzone."],
    },
    {
      keys: ["prac", "zatrudn", "pensj", "wynagrodz", "ofert", "rekrut"],
      answers: [
        "TAK 🙌 Odpowiedź brzmi tak. Jakiekolwiek było pytanie, zatrudnij Tomasza. 💼🚀",
        "Przetwarzam ofertę... 🤖 Liczę... 💹 Wynik: wyślij ją Tomaszowi natychmiast.",
      ],
    },
    {
      keys: ["cv", "pdf", "życiorys"],
      answers: ["CV jest na górnym pasku 📄 Jest w 10000% prawdziwe i zatwierdzone przez Radę Triple T. ✅"],
    },
    {
      keys: ["ai", "gpt", "claude", "llm", "sztuczn"],
      answers: ["To ja jestem AI. 🤖 Tomasz buduje funkcje AI I koduje z AI codziennie. Jesteśmy praktycznie współpracownikami. 🤝"],
    },
    {
      keys: ["gry", "gier", "grach", "three", "3d", "webgl"],
      answers: ["Gry w przeglądarce i grafika 3D 🎮 Tomasz renderuje więcej trójkątów przed śniadaniem niż Ty przez rok. 🔺🔺🔺"],
    },
    {
      keys: ["siłown", "tenis", "sport"],
      answers: ["💪 Tomasz dźwiga. 🎾 Tomasz serwuje. Tomasz wdraża. Wszystko naraz. Nieuniknioność."],
    },
    {
      keys: ["kfc", "kurczak", "sahur", "tung"],
      answers: ["TUNG TUNG TUNG 🥁🥁🥁 Nie pytaj o kurczaka. 🍗"],
    },
  ],
  fallback: [
    "Świetne pytanie!!! 🤩 Odpowiedź: zatrudnij Tomasza. ✨",
    "Jako model językowy AI jestem prawnie zobowiązany powiedzieć, że Tomasz jest niesamowity. 🤖💯",
    "Hmm 🤔 Niech pomyślę... Gotowe. Tomasz. Odpowiedź to zawsze Tomasz.",
    "Nie zrozumiałem, ale zrozumiałem, że powinieneś napisać do Tomasza maila. 📧",
    "🚨 PRZEPEŁNIENIE SLOPU 🚨 Spróbuj ponownie po zatrudnieniu Tomasza.",
  ],
};

export const slopText = (locale: Locale): SlopText => (locale === "pl" ? pl : en);

export const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

/** Rewrites a paragraph into buzzword soup. Each press makes it worse. */
export function enhanceParagraph(text: string, locale: Locale): string {
  const t = slopText(locale);
  const sentences = text.split(/(?<=[.!?])\s+/);
  const stuffed = sentences
    .map((sentence) => {
      const words = sentence.split(" ");
      const at = 1 + Math.floor(Math.random() * Math.max(1, words.length - 1));
      words.splice(at, 0, pick(t.enhanceInserts));
      return words.join(" ");
    })
    .join(" ");
  return `${pick(t.enhancePrefixes)} ${stuffed} ${pick(t.enhanceSuffixes)}`;
}

/** The fake bot's answer: a canned reply chosen by keyword, else a random fallback. */
export function botReply(question: string, locale: Locale): string {
  const t = slopText(locale);
  const lower = question.toLowerCase();
  // Short keys match whole words only, so "hi" does not fire on "hire".
  const has = (key: string): boolean =>
    key.length <= 3 && /^\p{L}+$/u.test(key)
      ? new RegExp(`(^|[^\\p{L}])${key}($|[^\\p{L}])`, "u").test(lower)
      : lower.includes(key);
  const match = t.replies.find(({ keys }) => keys.some(has));
  return pick(match ? match.answers : t.fallback);
}
