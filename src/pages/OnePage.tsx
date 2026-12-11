import { useEffect, useState, type JSX } from "react";
import { useLocation } from "react-router-dom";
import { ProjectCard } from "../components/ProjectCard";
import { localizeProject, projects, type Project } from "../data/projects";
import { stripLocale } from "../i18n/locales";
import { useLocale, useMessages } from "../i18n/useLocale";
import { ProjectDialog } from "../onepage/ProjectDialog";
import { scrollToSection, sectionForPath } from "../onepage/sections";
import styles from "../styles/onepage.module.scss";
import workStyles from "../styles/work.module.scss";
import { ContactPage } from "./ContactPage";
import { HomePage } from "./HomePage";

/** TEST: Home, Work and Contact stacked on one scrolling page. */
export function OnePage(): JSX.Element {
  const locale = useLocale();
  const { works, contact } = useMessages();
  const { pathname } = useLocation();
  const [openProject, setOpenProject] = useState<Project | null>(null);
  const localized = projects.map((project) => localizeProject(project, locale));
  const groups = [
    { title: works.commercial, items: localized.filter((p) => p.category === "commercial") },
    { title: works.freelance, items: localized.filter((p) => p.category === "freelance") },
    { title: works.experiments, items: localized.filter((p) => p.category === "experiments") },
  ];

  // Old links to /works and /contact land on their section.
  useEffect(() => {
    const target = sectionForPath(stripLocale(pathname));
    if (target !== "home") scrollToSection(target, "instant");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={styles.onePage}>
      <section className={`${styles.section} ${styles.homeSection}`} id="home">
        <HomePage />
      </section>

      <section aria-labelledby="work-title" className={styles.section} id="work">
        <h2 className={styles.sectionTitle} id="work-title">
          {works.title}
        </h2>
        {groups.map(({ title, items }) => (
          <div className={styles.group} key={title}>
            <h3 className={styles.groupTitle}>{title}</h3>
            <div className={workStyles.grid}>
              {items.map((project) => (
                <ProjectCard
                  key={project.slug}
                  onOpen={() => setOpenProject(project)}
                  project={project}
                />
              ))}
            </div>
          </div>
        ))}
      </section>

      <section aria-labelledby="contact-title" className={styles.section} id="contact">
        <h2 className={styles.sectionTitle} id="contact-title">
          {contact.title}
        </h2>
        <ContactPage embedded />
      </section>

      <ProjectDialog onClose={() => setOpenProject(null)} project={openProject} />
    </div>
  );
}
