import { useState, type JSX } from "react";
import {
  FaEnvelope,
  FaFile,
  FaGithub,
  FaLinkedin,
  FaStackOverflow,
} from "react-icons/fa";
import styles from "../styles/contact.module.scss";
import { useMessages } from "../i18n/useLocale";

const STACK_OVERFLOW_PROFILE = "https://stackoverflow.com/users/7306664/corashina?tab=profile";

export function ContactPage({ embedded = false }: { embedded?: boolean }): JSX.Element {
  const { contact } = useMessages();
  const [flairFailed, setFlairFailed] = useState(false);
  const flair = !flairFailed && (
    <a
      className={styles.flair}
      href={embedded ? STACK_OVERFLOW_PROFILE : "https://stackexchange.com/users/9864859"}
    >
      <img
        alt={contact.flairAlt}
        height="58"
        onError={() => setFlairFailed(true)}
        src="https://stackexchange.com/users/flair/9864859.png?theme=default"
        width="208"
      />
    </a>
  );

  // TEST: the one page closes with the email set large, icon-only links under it,
  // and the Stack Exchange badge, which now links to the Stack Overflow profile.
  if (embedded) {
    const iconLinks = [
      { href: contact.cvHref, label: contact.cv.toUpperCase(), Icon: FaFile },
      { href: "https://github.com/corashina", label: "GitHub", Icon: FaGithub },
      { href: "https://www.linkedin.com/in/corashina/", label: "LinkedIn", Icon: FaLinkedin },
    ];
    return (
      <section aria-label={contact.title} className={styles.closing}>
        <a className={styles.email} href="mailto:corashina@gmail.com">
          corashina@gmail.com
        </a>
        <ul aria-label={contact.linksLabel} className={styles.iconLinks}>
          {iconLinks.map(({ href, label, Icon }) => (
            <li key={href}>
              <a aria-label={label} href={href} title={label}>
                <Icon aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
        {flair}
      </section>
    );
  }

  return (
    <>
      {!embedded && <h1>{contact.title}</h1>}
      <section aria-label={embedded ? contact.title : undefined} className={embedded ? styles.embedded : undefined}>
        {!embedded && <h2>{contact.findMe}</h2>}
        <ul aria-label={contact.linksLabel} className={styles.contact}>
          <li>
            <a href="mailto:corashina@gmail.com">
              <FaEnvelope aria-hidden="true" />
              corashina@gmail.com
            </a>
          </li>
          <li>
            <a href={contact.cvHref}>
              <FaFile aria-hidden="true" />
              {contact.cv}
            </a>
          </li>
          <li className={styles.socialStart}>
            <a href="https://github.com/corashina">
              <FaGithub aria-hidden="true" />
              github <span>github.com/corashina</span>
            </a>
          </li>
          <li>
            <a href={STACK_OVERFLOW_PROFILE}>
              <FaStackOverflow aria-hidden="true" />
              stack overflow <span>stackoverflow.com/corashina</span>
            </a>
          </li>
          <li>
            <a href="https://www.linkedin.com/in/corashina/">
              <FaLinkedin aria-hidden="true" />
              linkedin <span>linkedin.com/in/corashina</span>
            </a>
          </li>
        </ul>
        {flair}
      </section>
    </>
  );
}
