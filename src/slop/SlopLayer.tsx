import { useEffect, useRef, useState, type JSX } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "../i18n/useLocale";
import { SlopChat } from "./SlopChat";
import { FakePopups, useGlitchHeadings } from "./SlopExtras";
import { pick, slopText } from "./slopText";
import { isMuted, playDing, playHorn, playTung, setMuted, unlockAudio } from "./sound";

const TRAIL = ["✨", "💎", "🔥", "⭐", "💸", "🚀", "🍗", "🥁", "👑", "💯"];
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

type Toast = { id: number; text: string };

/** Spawns a short-lived emoji at a point; it floats away and removes itself. */
function spawnEmoji(x: number, y: number, className: string, emoji = pick(TRAIL)): void {
  const node = document.createElement("span");
  node.className = className;
  node.textContent = emoji;
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;
  node.style.setProperty("--drift-x", `${(Math.random() - 0.5) * 160}px`);
  node.style.setProperty("--spin", `${(Math.random() - 0.5) * 720}deg`);
  document.body.appendChild(node);
  window.setTimeout(() => node.remove(), 1400);
}

function Ticker({ items, position }: { items: string[]; position: "top" | "bottom" }): JSX.Element {
  // Two copies side by side, so the loop is seamless.
  const line = items.join("  •  ");
  return (
    <div aria-hidden="true" className={`slop-ticker slop-ticker-${position}`}>
      <div className="slop-ticker-track">
        <span>{line}  •  </span>
        <span>{line}  •  </span>
      </div>
    </div>
  );
}

function LiveCounter({ live, viewers }: { live: string; viewers: string }): JSX.Element {
  const [count, setCount] = useState(1_234_567_890);
  useEffect(() => {
    const timer = window.setInterval(() => setCount((c) => c + Math.floor(Math.random() * 9999)), 120);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="slop-live">
      <span className="slop-live-dot">● {live}</span> 👁 {count.toLocaleString("en-US")} {viewers}
    </div>
  );
}

function Seals({ seals }: { seals: string[] }): JSX.Element {
  return (
    <div aria-hidden="true" className="slop-seals">
      {seals.map((text, index) => (
        <div className={`slop-seal slop-seal-${index}`} key={text}>
          <svg viewBox="0 0 200 200">
            <defs>
              <path d="M100,100 m-72,0 a72,72 0 1,1 144,0 a72,72 0 1,1 -144,0" id={`seal-path-${index}`} />
            </defs>
            <circle className="slop-seal-ring" cx="100" cy="100" r="96" />
            <circle className="slop-seal-inner" cx="100" cy="100" r="58" />
            <text className="slop-seal-text">
              <textPath href={`#seal-path-${index}`}>{`${text} ★ ${text} ★ `}</textPath>
            </text>
            <text className="slop-seal-star" textAnchor="middle" x="100" y="118">
              {["T", "✓", "∞", "27"][index % 4]}
            </text>
          </svg>
        </div>
      ))}
    </div>
  );
}

function Trending({ title, tags }: { title: string; tags: string[] }): JSX.Element {
  return (
    <aside aria-hidden="true" className="slop-trending">
      <h4>{title}</h4>
      <ol>
        {tags.map((tag, index) => (
          <li key={tag}>
            <span>
              {index + 1}. {tag}
            </span>
            <small>{(97.8 - index * 12.3).toFixed(1)}K posts</small>
          </li>
        ))}
      </ol>
    </aside>
  );
}

function Camera({ label, alert }: { label: string; alert: string }): JSX.Element {
  const [time, setTime] = useState("03:33:00");
  useEffect(() => {
    const started = Date.now();
    const timer = window.setInterval(() => {
      const seconds = Math.floor((Date.now() - started) / 1000);
      setTime(`03:${String(33 + Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <aside aria-hidden="true" className="slop-cam">
      <div className="slop-cam-label">
        <span className="slop-live-dot">●</span> {label} {time}
      </div>
      <div className="slop-cam-view">
        <span className="slop-cam-figure">🧍</span>
      </div>
      <div className="slop-cam-alert">⚠ {alert}</div>
    </aside>
  );
}

function CookieBanner({ title, body, accept, acceptMore }: Record<"title" | "body" | "accept" | "acceptMore", string>): JSX.Element | null {
  const [shown, setShown] = useState(true);
  const [grow, setGrow] = useState(1);
  if (!shown) return null;
  return (
    <div className="slop-cookie" role="region" aria-label={title} style={{ transform: `translateX(-50%) scale(${grow})` }}>
      <strong>{title}</strong>
      <p>{body}</p>
      <div className="slop-cookie-buttons">
        <button onClick={() => setShown(false)} type="button">
          {accept}
        </button>
        <button onClick={() => setGrow((g) => Math.min(g + 0.15, 1.6))} type="button">
          {acceptMore}
        </button>
      </div>
    </div>
  );
}

/** Everything the slop edition adds on top of the real site. Client only. */
export function SlopLayer(): JSX.Element | null {
  const locale = useLocale();
  const t = slopText(locale);
  const [mounted, setMounted] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [muted, setMutedState] = useState(isMuted());
  const [maxSlop, setMaxSlop] = useState(false);
  const toastId = useRef(0);
  const toastTexts = useRef(t.toasts);
  toastTexts.current = t.toasts;

  useEffect(() => setMounted(true), []);
  useGlitchHeadings(mounted);

  // Fake activity toasts, faster in maximum slop mode.
  useEffect(() => {
    if (!mounted) return;
    const timer = window.setInterval(
      () => {
        const id = (toastId.current += 1);
        setToasts((current) => [...current.slice(-3), { id, text: pick(toastTexts.current) }]);
        playDing();
        window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 5000);
      },
      maxSlop ? 900 : 4500,
    );
    return () => window.clearInterval(timer);
  }, [mounted, maxSlop]);

  // Cursor trail and click bursts.
  useEffect(() => {
    if (!mounted) return;
    let last = 0;
    const onMove = (event: PointerEvent): void => {
      const now = performance.now();
      if (now - last < 35) return;
      last = now;
      spawnEmoji(event.clientX, event.clientY, "slop-trail");
    };
    const onClick = (event: MouseEvent): void => {
      unlockAudio();
      playTung();
      for (let i = 0; i < 8; i += 1) spawnEmoji(event.clientX, event.clientY, "slop-burst");
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("click", onClick);
    };
  }, [mounted]);

  // Konami code: maximum slop mode.
  useEffect(() => {
    let progress = 0;
    const onKey = (event: KeyboardEvent): void => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      progress = key === KONAMI[progress] ? progress + 1 : key === KONAMI[0] ? 1 : 0;
      if (progress === KONAMI.length) {
        progress = 0;
        unlockAudio();
        playHorn();
        setMaxSlop((on) => !on);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("slop-max", maxSlop);
    if (!maxSlop) return;
    const rain = window.setInterval(() => {
      spawnEmoji(Math.random() * window.innerWidth, -20, "slop-rain");
    }, 60);
    return () => window.clearInterval(rain);
  }, [maxSlop]);

  if (!mounted) return null;

  // Straight into <body>, so the shaking page in maximum slop mode can't unpin them.
  return createPortal(
    <>
      <Ticker items={t.tickerTop} position="top" />
      <Ticker items={t.tickerBottom} position="bottom" />
      <LiveCounter live={t.live} viewers={t.viewers} />
      <Seals seals={t.seals} />
      <Trending tags={t.trending} title={t.trendingTitle} />
      <Camera alert={t.camAlert} label={t.camLabel} />
      <CookieBanner accept={t.cookieAccept} acceptMore={t.cookieAcceptMore} body={t.cookieBody} title={t.cookieTitle} />
      <div aria-live="polite" className="slop-toasts">
        {toasts.map((toast) => (
          <div className="slop-toast" key={toast.id}>
            {toast.text}
          </div>
        ))}
      </div>
      {maxSlop && <div className="slop-max-banner">{t.konami}</div>}
      <button
        className="slop-mute"
        onClick={() => {
          setMuted(!muted);
          setMutedState(!muted);
        }}
        type="button"
      >
        {muted ? t.unmute : t.mute}
      </button>
      <FakePopups />
      <SlopChat />
    </>,
    document.body,
  );
}
