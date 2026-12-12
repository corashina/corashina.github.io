import type { JSX } from "react";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import { FaRegEnvelope } from "react-icons/fa6";
import { TbFileCv } from "react-icons/tb";
import { useMessages } from "../i18n/useLocale";
import styles from "../styles/layout.module.scss";

/** The one page's contact links, as icons in the top bar. */
export function ContactLinks(): JSX.Element {
  const { contact } = useMessages();
  const links = [
    { href: "mailto:corashina@gmail.com", label: "corashina@gmail.com", Icon: FaRegEnvelope },
    { href: contact.cvHref, label: contact.cv.toUpperCase(), Icon: TbFileCv },
    { href: "https://github.com/corashina", label: "GitHub", Icon: FaGithub },
    { href: "https://www.linkedin.com/in/corashina/", label: "LinkedIn", Icon: FaLinkedin },
  ];
  return (
    <ul aria-label={contact.linksLabel} className={styles.contactLinks}>
      {links.map(({ href, label, Icon }) => (
        <li key={href}>
          <a aria-label={label} href={href} title={label}>
            <Icon aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
}
