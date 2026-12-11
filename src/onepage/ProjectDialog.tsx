import { useEffect, useRef, type JSX } from "react";
import { ProjectMedia } from "../components/ProjectMedia";
import type { Project } from "../data/projects";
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
          <button aria-label="Close" className={styles.dialogClose} onClick={onClose} type="button">
            ×
          </button>
          <ProjectMedia interactive loadingMode="eager" media={project.media} />
          <div>
            <h3 className={styles.dialogTitle} id="project-dialog-title">
              {project.title}
            </h3>
            <p className={workStyles.detailYear}>
              <time dateTime={project.startedAt}>{project.startedLabel}</time>
            </p>
            <p>{project.description}</p>
            <ul className={workStyles.tools}>
              {project.tools.map((tool) => (
                <li key={tool}>{tool}</li>
              ))}
            </ul>
            <p className={workStyles.links}>
              <a href={project.sourceUrl}>{project.sourceLabel}</a>
              {project.demoUrl && <a href={project.demoUrl}>{works.playLink}</a>}
            </p>
          </div>
        </article>
      )}
    </dialog>
  );
}
