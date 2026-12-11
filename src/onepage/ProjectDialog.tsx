import { useEffect, useRef, type JSX } from "react";
import type { IconType } from "react-icons";
import { FaGithub } from "react-icons/fa";
import { FaArrowUpRightFromSquare, FaPlay, FaXmark } from "react-icons/fa6";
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
  const links = project ? projectLinks(project, works) : [];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (project && !dialog.open) dialog.showModal?.();
    if (!project && dialog.open) dialog.close();
  }, [project]);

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
      {project && (
        <article className={styles.dialogBody}>
          <header className={styles.dialogHeader}>
            <div className={styles.dialogHeading}>
              <h3 className={styles.dialogTitle} id="project-dialog-title">
                {project.title}
              </h3>
              <p className={styles.dialogYear}>
                <time dateTime={project.startedAt}>{project.startedLabel}</time>
              </p>
            </div>
            <button aria-label={works.closeLabel} className={styles.dialogClose} onClick={onClose} type="button">
              <FaXmark aria-hidden="true" />
            </button>
          </header>
          <div className={styles.dialogMedia}>
            <ProjectMedia interactive loadingMode="eager" media={project.media} />
          </div>
          <div className={styles.dialogText}>
            <p className={styles.dialogDescription}>{project.description}</p>
            <ul className={workStyles.tools}>
              {project.tools.map((tool) => (
                <li key={tool}>{tool}</li>
              ))}
            </ul>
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
        </article>
      )}
    </dialog>
  );
}

type ProjectLink = { href: string; label: string; Icon: IconType };

/** The source link (GitHub or the product's page) and the playable build, as icons. */
function projectLinks(project: Project, works: Messages["works"]): ProjectLink[] {
  const onGithub = new URL(project.sourceUrl).hostname === "github.com";
  const links: ProjectLink[] = [
    onGithub
      ? { href: project.sourceUrl, label: "GitHub", Icon: FaGithub }
      : { href: project.sourceUrl, label: works.productLabel, Icon: FaArrowUpRightFromSquare },
  ];
  if (project.demoUrl) links.push({ href: project.demoUrl, label: works.playLabel, Icon: FaPlay });
  return links;
}
