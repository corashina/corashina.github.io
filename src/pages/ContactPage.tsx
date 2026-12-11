import type { JSX } from "react";
import { FaEnvelope, FaFile, FaGithub, FaLinkedin } from "react-icons/fa";
import styles from "../styles/contact.module.scss";
import { useMessages } from "../i18n/useLocale";

// TEST: not routed on the one page, where the contact links are icons in the top bar.
export function ContactPage(): JSX.Element {
  const { contact } = useMessages();

  return (
    <>
      <h1>{contact.title}</h1>
      <section>
        <h2>{contact.findMe}</h2>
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
            <a href="https://www.linkedin.com/in/corashina/">
              <FaLinkedin aria-hidden="true" />
              linkedin <span>linkedin.com/in/corashina</span>
            </a>
          </li>
        </ul>
      </section>
    </>
  );
}
