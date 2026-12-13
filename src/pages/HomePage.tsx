import type { JSX, ReactNode } from "react";
import { useMessages } from "../i18n/useLocale";
import { EnhanceableParagraph, SlopHero } from "../slop/SlopParts";
import styles from "../styles/home.module.scss";

export function HomePage({ heading }: { heading?: ReactNode }): JSX.Element {
  const { home, meta } = useMessages();
  return (
    <div className={styles.home}>
      <div className={styles.introduction}>
        {/* The name shows in the top bar; the page heading stays for screen readers. */}
        <h1 className={styles.visuallyHidden} id="home-title">
          {meta.name}
        </h1>
        <SlopHero />
        {heading}
        <div className={styles.body}>
          {home.intro.map((paragraph) => (
            <EnhanceableParagraph key={paragraph} text={paragraph} />
          ))}
        </div>
      </div>
    </div>
  );
}
