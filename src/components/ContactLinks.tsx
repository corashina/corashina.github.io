import { useEffect, useRef, useState, type JSX, type MouseEvent } from "react";
import { FaEnvelope, FaGithub, FaLinkedin } from "react-icons/fa";
import { TbFileCv } from "react-icons/tb";
import { useMessages } from "../i18n/useLocale";
import styles from "../styles/layout.module.scss";

const EMAIL = "corashina@gmail.com";
const COPIED_NOTE_MS = 2000;

/** True on mouse and trackpad devices, where a mailto link often has no mail program behind it. */
const hasFinePointer = (): boolean =>
  typeof window.matchMedia === "function" && window.matchMedia("(pointer: fine)").matches;

/**
 * The mail icon. With a mouse it copies the address and says so, because many computers
 * have no mail program for mailto links. On touch devices it opens the mail app.
 */
function MailLink(): JSX.Element {
  const { contact } = useMessages();
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onClick = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (!hasFinePointer() || !navigator.clipboard) return;
    event.preventDefault();
    const href = event.currentTarget.href;
    navigator.clipboard.writeText(EMAIL).then(
      () => {
        setCopied(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), COPIED_NOTE_MS);
      },
      () => {
        window.location.href = href;
      },
    );
  };

  return (
    <>
      <a aria-label={EMAIL} href={`mailto:${EMAIL}`} onClick={onClick} title={EMAIL}>
        <FaEnvelope aria-hidden="true" />
      </a>
      <span className={styles.copiedNote} role="status">
        {copied ? contact.emailCopied : ""}
      </span>
    </>
  );
}

/** The one page's contact links, as icons in the top bar. */
export function ContactLinks(): JSX.Element {
  const { contact } = useMessages();
  const links = [
    { href: contact.cvHref, label: contact.cv.toUpperCase(), Icon: TbFileCv, newTab: true },
    { href: "https://github.com/corashina", label: "GitHub", Icon: FaGithub, newTab: false },
    { href: "https://www.linkedin.com/in/corashina/", label: "LinkedIn", Icon: FaLinkedin, newTab: false },
  ];
  return (
    <ul aria-label={contact.linksLabel} className={styles.contactLinks}>
      <li className={styles.mailItem}>
        <MailLink />
      </li>
      {links.map(({ href, label, Icon, newTab }) => (
        <li key={href}>
          <a
            aria-label={label}
            href={href}
            title={label}
            {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            <Icon aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
}
