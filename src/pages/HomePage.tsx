import type { JSX, ReactNode } from "react";
import { useMessages } from "../i18n/useLocale";
import styles from "../styles/home.module.scss";

export function HomePage({ children }: { children?: ReactNode }): JSX.Element {
  const { home, meta } = useMessages();
  return (
    <div className={styles.home}>
      <section className={styles.introduction} aria-labelledby="home-title">
        {/* TEST: the name shows in the top bar; the heading stays for screen readers. */}
        <h1 className={styles.visuallyHidden} id="home-title">
          {meta.name}
        </h1>
        <div className={styles.body}>
          {home.intro.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        {children}
      </section>
    </div>
  );
}
