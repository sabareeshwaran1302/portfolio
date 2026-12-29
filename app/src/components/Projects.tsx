import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { PROJECTS, type Project } from "../data/content";
import { onProjectRequest } from "../lib/bus";
import Reveal, { EASE } from "./Reveal";
import ProjectVisual from "./ProjectVisual";
import ProjectModal from "./ProjectModal";

const FILTERS = [
  { id: "all", label: "All", count: PROJECTS.length },
  {
    id: "systems",
    label: "Systems & DB",
    count: PROJECTS.filter((project) => project.category === "systems").length,
  },
  {
    id: "automation",
    label: "Automation",
    count: PROJECTS.filter((project) => project.category === "automation").length,
  },
  {
    id: "algorithms",
    label: "Algorithms",
    count: PROJECTS.filter((project) => project.category === "algorithms").length,
  },
];

export default function Projects() {
  const [filter, setFilter] = useState("all");
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const reduce = useReducedMotion();

  const closeModal = useCallback(() => setActiveProject(null), []);

  useEffect(
    () =>
      onProjectRequest((id) => {
        const found = PROJECTS.find((project) => project.id === id);
        if (found) setActiveProject(found);
      }),
    []
  );

  const visible =
    filter === "all" ? PROJECTS : PROJECTS.filter((project) => project.category === filter);

  return (
    <section className="section section-tinted" id="projects" aria-labelledby="projects-title">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <span className="kicker">03 / Projects</span>
            <h2 className="section-title" id="projects-title">
              Featured <em>projects.</em>
            </h2>
            <p className="section-lead">
              Four working systems built around observability, reliability, monitoring and graph
              algorithms. Open a project to see the architecture and engineering decisions.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.06}>
          <div className="filter-bar project-filter" role="group" aria-label="Filter projects">
            {FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`filter-tab ${filter === item.id ? "active" : ""}`}
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
              >
                {item.label} <span className="mono">{item.count}</span>
              </button>
            ))}
          </div>
        </Reveal>

        <div className="project-grid">
          {visible.map((project, index) => (
            <motion.article
              key={project.id}
              className="project-card"
              style={{ "--accent": project.accent } as CSSProperties}
              initial={reduce ? false : { opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.6, ease: EASE, delay: (index % 2) * 0.08 }}
              data-cursor="VIEW PROJECT"
              onClick={() => setActiveProject(project)}
            >
              <div className="project-visual">
                <ProjectVisual id={project.id} />
                <span className="project-num mono" aria-hidden="true">
                  {project.number}
                </span>
              </div>

              <div className="project-body">
                <span className="project-cat mono">{project.categoryLabel}</span>
                <h3 className="project-name">{project.name}</h3>
                <p className="project-tagline">{project.tagline}</p>
                <p className="project-summary">{project.summary}</p>
                <div className="tags">
                  {project.tags.map((tag) => (
                    <span className="tag" key={tag}>
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="project-actions">
                  <button
                    type="button"
                    className="btn-line"
                    data-cursor="EXPLORE"
                    onClick={(event) => {
                      event.stopPropagation();
                      setActiveProject(project);
                    }}
                  >
                    Explore project <ArrowUpRight aria-hidden="true" />
                  </button>
                  <a
                    className="btn-line"
                    href={project.repo}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="OPEN"
                    onClick={(event) => event.stopPropagation()}
                  >
                    GitHub <ArrowUpRight aria-hidden="true" />
                  </a>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>

      <ProjectModal project={activeProject} onClose={closeModal} />
    </section>
  );
}
