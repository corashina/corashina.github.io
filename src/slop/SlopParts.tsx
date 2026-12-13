import { useEffect, useState, type JSX } from "react";
import { useLocale } from "../i18n/useLocale";
import { enhanceParagraph, slopText } from "./slopText";
import { playHorn, unlockAudio } from "./sound";

/** The gold 3D name banner over the About section. */
export function SlopHero(): JSX.Element {
  const t = slopText(useLocale());
  return (
    <div className="slop-hero">
      <div className="slop-hero-kicker">{t.heroKicker}</div>
      <div className="slop-hero-title" data-text={t.heroTitle}>
        {t.heroTitle}
      </div>
      <div className="slop-hero-ribbon">{t.heroSub}</div>
    </div>
  );
}

/** A paragraph with an "AI-enhance" button that rewrites it into worse buzzword soup. */
export function EnhanceableParagraph({ text, className }: { text: string; className?: string }): JSX.Element {
  const locale = useLocale();
  const t = slopText(locale);
  const [shown, setShown] = useState(text);
  const [busy, setBusy] = useState(false);

  // A new language or project starts from the real text again.
  useEffect(() => setShown(text), [text]);

  return (
    <div className="slop-enhance">
      <p className={className}>{shown}</p>
      <button
        className="slop-enhance-button"
        disabled={busy}
        onClick={() => {
          unlockAudio();
          setBusy(true);
          window.setTimeout(() => {
            setShown((current) => enhanceParagraph(current, locale));
            setBusy(false);
            playHorn();
          }, 900);
        }}
        type="button"
      >
        {busy ? t.enhancing : t.enhance}
      </button>
    </div>
  );
}
