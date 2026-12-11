import type { JSX } from "react";
import { Link } from "react-router-dom";
import type { Project } from "../data/projects";
import { useLocalizedPath } from "../i18n/useLocale";
import styles from "../styles/work.module.scss";
import { ProjectMedia } from "./ProjectMedia";

type ProjectCardProps = {
  project: Project;
  /** One-page test: open the project over the page instead of going to its own page. */
  onOpen?: () => void;
};

export function ProjectCard({ project, onOpen }: ProjectCardProps): JSX.Element {
  const localize = useLocalizedPath();
  return (
    <Link
      aria-label={project.title}
      className={styles.card}
      onClick={(event) => {
        if (!onOpen || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        onOpen();
      }}
      to={localize(`/works/${project.slug}`)}
    >
      <ProjectMedia interactive loadingMode="viewport" media={project.media} />
      <span className={styles.cardHeader}>
        <span className={styles.cardTitle}>{project.title}</span>
        <time dateTime={project.startedAt}>{project.startedLabel}</time>
      </span>
    </Link>
  );
}
