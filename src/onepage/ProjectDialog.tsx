import { useEffect, useRef, useState, type JSX } from "react";
import type { IconType } from "react-icons";
import { FaExternalLinkAlt, FaGithub } from "react-icons/fa";
import { FaXmark } from "react-icons/fa6";
import { ProjectMedia } from "../components/ProjectMedia";
import type { Project } from "../data/projects";
import type { Messages } from "../i18n/messages";
import { useMessages } from "../i18n/useLocale";
import styles from "../styles/onepage.module.scss";
import workStyles from "../styles/work.module.scss";

type ProjectDialogProps = {
  project: Project | null;
  onClose: () => void;
};

/** A project's details over the one-page site, so the reader never leaves the list. */
export function ProjectDialog({ project, onClose }: ProjectDialogProps): JSX.Element {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // The native close event also fires when the address change closes the dialog;
  // only a close while a project is still shown (Esc) needs handling.
  const projectRef = useRef(project);
  projectRef.current = project;
  const { works } = useMessages();
  // The page's HTML is written at build time without the popup's contents (a
  // modal only opens with script), so they are added once the app has taken
  // over the page; opening a popup straight from its address works the same.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const shown = mounted ? project : null;
  const links = shown ? projectLinks(shown, works) : [];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (shown && !dialog.open) dialog.showModal?.();
    if (!shown && dialog.open) dialog.close();
  }, [shown]);

  return (
    <dialog
      aria-labelledby="project-dialog-title"
      className={styles.dialog}
      onClick={(event) => {
        // A click on the backdrop lands on the dialog element itself.
        if (event.target === event.currentTarget) onClose();
      }}
      onClose={() => {
        if (projectRef.current) onClose();
      }}
      ref={dialogRef}
    >
      {shown && (
        <article className={styles.dialogBody}>
          <header className={styles.dialogHeader}>
            <div className={styles.dialogHeading}>
              <h3 className={styles.dialogTitle} id="project-dialog-title">
                {shown.title}
              </h3>
              <p className={styles.dialogYear}>
                <time dateTime={shown.startedAt}>{shown.startedLabel}</time>
              </p>
            </div>
            <button aria-label={works.closeLabel} className={styles.dialogClose} onClick={onClose} type="button">
              <FaXmark aria-hidden="true" />
            </button>
          </header>
          <div className={styles.dialogMedia}>
            <ProjectMedia autoPlay interactive loadingMode="eager" media={shown.media} />
            <ul className={styles.dialogLinks}>
              {links.map(({ href, label, Icon }) => (
                <li key={href}>
                  <a aria-label={label} href={href} title={label}>
                    <Icon aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className={styles.dialogText}>
            <p className={styles.dialogDescription}>{shown.description}</p>
            <ul className={workStyles.tools}>
              {shown.tools.map((tool) => (
                <li key={tool}>{tool}</li>
              ))}
            </ul>
          </div>
        </article>
      )}
    </dialog>
  );
}

type ProjectLink = { href: string; label: string; Icon: IconType };

/** The source link (GitHub or the product's page) and the playable build, shown as icons on the media. */
function projectLinks(project: Project, works: Messages["works"]): ProjectLink[] {
  const onGithub = new URL(project.sourceUrl).hostname === "github.com";
  const links: ProjectLink[] = [
    onGithub
      ? { href: project.sourceUrl, label: works.githubLink, Icon: FaGithub }
      : { href: project.sourceUrl, label: works.productLink, Icon: FaExternalLinkAlt },
  ];
  if (project.demoUrl) links.push({ href: project.demoUrl, label: works.playLink, Icon: FaExternalLinkAlt });
  return links;
}
