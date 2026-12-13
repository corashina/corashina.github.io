import { useEffect, useRef, useState, type JSX } from "react";
import { useLocale } from "../i18n/useLocale";
import { extrasText, zalgo } from "./extrasText";
import { playBlip, playDing, playHorn, unlockAudio } from "./sound";

/** A carousel of made-up reviews, each with six stars out of five. */
export function Testimonials(): JSX.Element {
  const t = extrasText(useLocale());
  const [index, setIndex] = useState(0);
  const count = t.testimonials.length;

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % count), 3800);
    return () => window.clearInterval(timer);
  }, [count]);

  const shown = t.testimonials[index % count];
  return (
    <div className="slop-testimonials">
      <h4 className="slop-box-title">{t.testimonialsTitle}</h4>
      <figure className="slop-quote" key={`${index}-${shown.name}`}>
        <div aria-label={t.starsLabel} className="slop-stars" role="img">
          ★★★★★★ <small>6/5</small>
        </div>
        <blockquote>“{shown.quote}”</blockquote>
        <figcaption>
          <span className="slop-quote-avatar">{shown.avatar}</span>
          <span>
            <strong>{shown.name}</strong>
            <small>{shown.role}</small>
          </span>
          <span className="slop-verified">✔ {t.verified}</span>
        </figcaption>
      </figure>
      <div className="slop-quote-nav">
        <button aria-label={t.previous} onClick={() => setIndex((i) => (i - 1 + count) % count)} type="button">
          ◀
        </button>
        <span aria-hidden="true">
          {t.testimonials.map((item, i) => (
            <i className={i === index % count ? "on" : ""} key={item.name} />
          ))}
        </span>
        <button aria-label={t.next} onClick={() => setIndex((i) => (i + 1) % count)} type="button">
          ▶
        </button>
      </div>
      <p className="slop-disclaimer">{t.testimonialsNote}</p>
    </div>
  );
}

const START_PRICE = 13.37;

function formatUsd(value: number): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 });
}

/** A live chart of a coin whose price only goes up, and a button that "mints" the CV. */
export function TomaszCoin(): JSX.Element {
  const locale = useLocale();
  const t = extrasText(locale);
  const [prices, setPrices] = useState<number[]>(() => Array.from({ length: 40 }, (_, i) => START_PRICE * 1.03 ** i));
  const [mint, setMint] = useState<{ state: "idle" | "minting" | "done"; progress: number; token: number }>({
    state: "idle",
    progress: 0,
    token: 0,
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPrices((current) => {
        const last = current[current.length - 1];
        return [...current.slice(1), last * (1.005 + Math.random() * 0.05)];
      });
    }, 450);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (mint.state !== "minting") return;
    if (mint.progress >= 100) {
      playHorn();
      setMint((m) => ({ ...m, state: "done" }));
      return;
    }
    const timer = window.setTimeout(() => {
      playBlip();
      setMint((m) => ({ ...m, progress: Math.min(100, m.progress + 4 + Math.random() * 9) }));
    }, 90);
    return () => window.clearTimeout(timer);
  }, [mint]);

  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const points = prices
    .map((price, i) => `${(i / (prices.length - 1)) * 300},${110 - ((price - min) / (max - min || 1)) * 100}`)
    .join(" ");
  const last = prices[prices.length - 1];
  const gain = ((last - START_PRICE) / START_PRICE) * 100;

  return (
    <div className="slop-coin">
      <h4 className="slop-box-title">{t.coinTitle}</h4>
      <div className="slop-coin-price">
        <span className="slop-coin-logo">T</span>
        <strong>${formatUsd(last)}</strong>
        <span className="slop-coin-gain">▲ +{Math.round(gain).toLocaleString("en-US")}%</span>
      </div>
      <svg aria-hidden="true" className="slop-coin-chart" preserveAspectRatio="none" viewBox="0 0 300 120">
        <defs>
          <linearGradient id="slop-coin-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#00ff85" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#00ff85" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon fill="url(#slop-coin-fill)" points={`0,120 ${points} 300,120`} />
        <polyline fill="none" points={points} stroke="#00ff85" strokeWidth="3" />
      </svg>
      <ul className="slop-coin-stats">
        {t.coinStats.map((stat) => (
          <li key={stat}>{stat}</li>
        ))}
      </ul>
      {mint.state === "idle" && (
        <button
          className="slop-mint"
          onClick={() => {
            unlockAudio();
            setMint({ state: "minting", progress: 0, token: 1 + Math.floor(Math.random() * 9998) });
          }}
          type="button"
        >
          {t.mint}
        </button>
      )}
      {mint.state === "minting" && (
        <div className="slop-progress" role="progressbar" aria-valuenow={Math.round(mint.progress)}>
          <div style={{ width: `${mint.progress}%` }} />
          <span>
            {t.minting} {Math.round(mint.progress)}%
          </span>
        </div>
      )}
      {mint.state === "done" && (
        <p className="slop-mint-done">
          {t.minted(String(mint.token).padStart(5, "0"))}{" "}
          <button onClick={() => setMint({ state: "idle", progress: 0, token: 0 })} type="button">
            {t.mintAgain}
          </button>
        </p>
      )}
      <p className="slop-disclaimer">{t.coinNote}</p>
    </div>
  );
}

/** The band between About me and Work: reviews and the coin. */
export function SlopInterlude(): JSX.Element {
  return (
    <div className="slop-interlude">
      <Testimonials />
      <TomaszCoin />
    </div>
  );
}

type Popup = "install" | "recruiters" | "typing";

/** "Install TomaszOS?", "recruiters near you" and "Tomasz is typing…", on timers. */
export function FakePopups(): JSX.Element {
  const locale = useLocale();
  const t = extrasText(locale);
  const [open, setOpen] = useState<Record<Popup, boolean>>({ install: false, recruiters: false, typing: false });
  const [asks, setAsks] = useState(0);
  const [install, setInstall] = useState<number | null>(null);
  const [recruiters, setRecruiters] = useState({ count: 3, metres: 400 });
  const [typingGaveUp, setTypingGaveUp] = useState(false);

  const show = (popup: Popup, value = true): void => setOpen((o) => ({ ...o, [popup]: value }));

  useEffect(() => {
    const timers = [
      window.setTimeout(() => show("install"), 7000),
      window.setTimeout(() => {
        show("recruiters");
        playDing();
      }, 15000),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  // The recruiters keep getting closer.
  useEffect(() => {
    if (!open.recruiters) return;
    const timer = window.setInterval(
      () =>
        setRecruiters((r) => ({
          count: r.count + (Math.random() < 0.3 ? 1 : 0),
          metres: Math.max(1, Math.round(r.metres * 0.82)),
        })),
      1500,
    );
    return () => window.clearInterval(timer);
  }, [open.recruiters]);

  // Tomasz types, then thinks better of it, then types again.
  useEffect(() => {
    let alive = true;
    const timers: number[] = [];
    const cycle = (): void => {
      if (!alive) return;
      setTypingGaveUp(false);
      show("typing");
      timers.push(window.setTimeout(() => setTypingGaveUp(true), 6000));
      timers.push(window.setTimeout(() => show("typing", false), 8500));
      timers.push(window.setTimeout(cycle, 20000));
    };
    timers.push(window.setTimeout(cycle, 4000));
    return () => {
      alive = false;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Install progress climbs to 99% and stays there.
  const installTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (install === null || install >= 99) return;
    installTimer.current = window.setTimeout(() => setInstall((p) => Math.min(99, (p ?? 0) + 3 + Math.random() * 8)), 160);
    return () => window.clearTimeout(installTimer.current);
  }, [install]);

  const notNow = (): void => {
    show("install", false);
    setAsks((n) => n + 1);
    // It comes back, more desperate each time.
    window.setTimeout(() => show("install"), 12000);
  };

  return (
    <>
      {open.install && (
        <div aria-label={t.installTitle} className="slop-popup slop-install" role="dialog" style={{ fontSize: `${1 + Math.min(asks, 5) * 0.08}rem` }}>
          <div className="slop-install-icon">T</div>
          <div className="slop-install-body">
            <strong>{asks === 0 ? t.installTitle : t.installAgain[Math.min(asks, t.installAgain.length) - 1]}</strong>
            <p>{t.installBody}</p>
            {install === null ? (
              <div className="slop-popup-buttons">
                <button
                  onClick={() => {
                    unlockAudio();
                    setInstall(0);
                  }}
                  type="button"
                >
                  {t.install}
                </button>
                <button onClick={notNow} type="button">
                  {t.notNow}
                </button>
              </div>
            ) : (
              <div className="slop-progress">
                <div style={{ width: `${install}%` }} />
                <span>{install >= 99 ? t.installStuck : `${t.installing} ${Math.floor(install)}%`}</span>
              </div>
            )}
          </div>
        </div>
      )}
      {open.recruiters && (
        <div className="slop-popup slop-recruiters" role="status">
          <div aria-hidden="true" className="slop-radar">
            <span>📍</span>
          </div>
          <div>
            <strong>{t.recruitersTitle(recruiters.count)}</strong>
            <p>{t.recruitersBody(recruiters.metres)}</p>
            <div className="slop-popup-buttons">
              <button onClick={() => show("recruiters", false)} type="button">
                {t.recruitersConnect}
              </button>
              <button
                onClick={() => {
                  show("recruiters", false);
                  window.setTimeout(() => {
                    setRecruiters({ count: 5, metres: 300 });
                    show("recruiters");
                  }, 10000);
                }}
                type="button"
              >
                {t.recruitersRun}
              </button>
            </div>
          </div>
        </div>
      )}
      {open.typing && (
        <div aria-live="polite" className="slop-popup slop-typing">
          <span className="slop-typing-avatar">T</span>
          {typingGaveUp ? (
            <em>{t.typingGaveUp}</em>
          ) : (
            <span>
              {t.typing}
              <span className="slop-chat-typing">
                <span>●</span>
                <span>●</span>
                <span>●</span>
              </span>
            </span>
          )}
        </div>
      )}
    </>
  );
}

/**
 * Every few seconds one heading turns to Zalgo for about a second. The garbled copy is drawn
 * by CSS from a data attribute, so React's own text in the heading is never touched.
 */
export function useGlitchHeadings(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    const timers: number[] = [];
    const tick = (): void => {
      const headings = Array.from(document.querySelectorAll<HTMLElement>("main h2, main h3, dialog h3"));
      const visible = headings.filter((h) => {
        const box = h.getBoundingClientRect();
        return box.bottom > 0 && box.top < window.innerHeight && box.width > 0;
      });
      const target = visible[Math.floor(Math.random() * visible.length)];
      if (target) {
        target.dataset.zalgo = zalgo(target.textContent ?? "");
        target.classList.add("slop-zalgo");
        playBlip();
        timers.push(
          window.setTimeout(() => {
            target.classList.remove("slop-zalgo");
            delete target.dataset.zalgo;
          }, 700 + Math.random() * 600),
        );
      }
      timers.push(window.setTimeout(tick, 2500 + Math.random() * 3000));
    };
    timers.push(window.setTimeout(tick, 2000));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [enabled]);
}
