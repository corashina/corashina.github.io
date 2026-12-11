import type { JSX } from "react";
import { ProjectCard } from "../components/ProjectCard";
import { localizeProject, projects } from "../data/projects";
import { useLocale, useMessages } from "../i18n/useLocale";
import styles from "../styles/work.module.scss";

export function WorksPage(): JSX.Element {
  const locale = useLocale();
  const { works } = useMessages();
  const localized = projects.map((project) => localizeProject(project, locale));
  const commercialProjects = localized.filter((project) => project.category === "commercial");
  const personalProjects = localized.filter((project) => project.category === "personal");

  return (
    <section className={styles.workPage}>
      <h1>{works.title}</h1>
      <h2>{works.commercial}</h2>
      <div className={styles.grid}>
        {commercialProjects.map((project) => (
          <ProjectCard key={project.slug} project={project} />
        ))}
      </div>
      <h2>{works.personal}</h2>
      <div className={styles.grid}>
        {personalProjects.map((project) => (
          <ProjectCard key={project.slug} project={project} />
        ))}
      </div>
    </section>
  );
}
