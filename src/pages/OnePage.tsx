import { useEffect, useState, type JSX } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { getProjectBySlug, localizeProject, projects } from "../data/projects";
import { useLocale, useMessages } from "../i18n/useLocale";
import { ProjectDialog } from "../onepage/ProjectDialog";
import { scrollToSection, type OnePageLocation, type SectionId } from "../onepage/sections";
import styles from "../styles/onepage.module.scss";
import { HomePage } from "./HomePage";
import { NotFoundPage } from "./NotFoundPage";

type OpenedFromList = { openedFromList?: boolean } | null;

/**
 * The whole site on one scrolling page: About me, then Work; contact links sit in the top bar.
 * The section and project come from the route (not the live address), so a copy of the page
 * that is sliding out keeps showing what it showed.
 */
export function OnePage({ section }: { section: SectionId }): JSX.Element {
  const locale = useLocale();
  const navigate = useNavigate();
  const { home, works } = useMessages();
  const { state } = useLocation();
  const { slug } = useParams();
  const place: OnePageLocation | null = slug
    ? getProjectBySlug(slug)
      ? { section: "work", slug }
      : null
    : { section };
  const [atTop, setAtTop] = useState(true);

  // /works and /works/<project> land on the Work section.
  useEffect(() => {
    if (place && place.section !== "home") scrollToSection(place.section, "instant");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The "↓ work" cue shows only before the reader starts scrolling.
  useEffect(() => {
    // Hidden when the Work heading is already on the first screen (wide screens).
    const onScroll = (): void => {
      const work = document.getElementById("work-title");
      const workBelowFold = !work || work.getBoundingClientRect().top > window.innerHeight - 40;
      setAtTop(window.scrollY < 40 && workBelowFold);
    };
    onScroll();
    // Fonts and the hero canvas settle after mount, moving the Work heading.
    const resizeObserver = new ResizeObserver(onScroll);
    resizeObserver.observe(document.body);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  if (!place) return <NotFoundPage />;

  const localized = projects.map((project) => localizeProject(project, locale));
  const groups = [
    { title: works.commercial, items: localized.filter((p) => p.category === "commercial") },
    {
      title: works.personal,
      // MIBSI Cluster Bridge leads the personal projects; the rest stay newest first.
      items: localized
        .filter((p) => p.category === "personal")
        .sort((a, b) => Number(b.slug === "mibsi-cluster-bridge") - Number(a.slug === "mibsi-cluster-bridge")),
    },
  ];
  const found = place.slug ? getProjectBySlug(place.slug) : undefined;
  const openProject = found ? localizeProject(found, locale) : null;

  const closeProject = (): void => {
    // Opened from the list: step back, so Back after closing does not reopen it.
    if ((state as OpenedFromList)?.openedFromList) navigate(-1);
    else navigate("/works", { replace: true });
  };

  return (
    <div className={styles.onePage}>
      <section aria-labelledby="about-title" className={`${styles.section} ${styles.homeSection}`} id="home">
        <HomePage
          heading={
            <h2 className={styles.sectionTitle} id="about-title">
              {home.title}
            </h2>
          }
        />
      </section>

      <a
        aria-hidden={!atTop}
        className={`${styles.scrollCue} ${atTop ? "" : styles.scrollCueHidden}`}
        href={"/works"}
        onClick={(event) => {
          event.preventDefault();
          scrollToSection("work");
        }}
        tabIndex={atTop ? undefined : -1}
      >
        <span aria-hidden="true">↓</span> {works.title.toLowerCase()}
      </a>

      <section aria-labelledby="work-title" className={styles.section} id="work">
        <h2 className={styles.sectionTitle} id="work-title">
          {works.title}
        </h2>
        {groups.map(({ title, items }) => (
          <div className={styles.group} key={title}>
            <h3 className={styles.groupTitle}>{title}</h3>
            {/* A plain list; the image or video shows only in the project popup. */}
            <ul className={styles.projectList}>
              {items.map((project, index) => (
                <li key={project.slug}>
                  <Link
                    className={
                      index === 0 || items[index - 1].startedLabel !== project.startedLabel
                        ? `${styles.projectRow} ${styles.newYear}`
                        : styles.projectRow
                    }
                    onClick={(event) => {
                      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                      event.preventDefault();
                      navigate(`/works/${project.slug}`, {
                        state: { openedFromList: true },
                      });
                    }}
                    to={`/works/${project.slug}`}
                  >
                    <span className={styles.projectTitle}>{project.title}</span>
                    <span className={styles.projectDescription}>{project.description}</span>
                    <time className={styles.projectYear} dateTime={project.startedAt}>
                      {project.startedLabel}
                    </time>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <ProjectDialog onClose={closeProject} project={openProject} />
    </div>
  );
}
