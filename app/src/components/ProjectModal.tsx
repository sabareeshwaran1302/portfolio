import { useEffect, useRef, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Check, X } from "lucide-react";
import type { Project } from "../data/content";
import { EASE } from "./Reveal";

export default function ProjectModal({
  project,
  onClose,
}: {
  project: Project | null;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!project) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.classList.add("is-locked");
    const timer = window.setTimeout(() => closeRef.current?.focus(), 80);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("is-locked");
      window.clearTimeout(timer);
    };
  }, [project, onClose]);

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            style={{ "--accent": project.accent } as CSSProperties}
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.32, ease: EASE }}
          >
            <header className="modal-head">
              <div>
                <span className="kicker">
                  {project.number} / {project.categoryLabel}
                </span>
                <h2 id="project-modal-title">{project.name}</h2>
                <p className="modal-tagline">{project.tagline}</p>
              </div>
              <button
                ref={closeRef}
                type="button"
                className="icon-btn modal-close"
                aria-label="Close project details"
                onClick={onClose}
              >
                <X aria-hidden="true" />
              </button>
            </header>

            <div className="modal-body">
              <div className="modal-col">
                <section>
                  <h3>Overview</h3>
                  <p>{project.overview}</p>
                </section>
                <section>
                  <h3>Problem</h3>
                  <p>{project.problem}</p>
                </section>
                <section>
                  <h3>Solution</h3>
                  <p>{project.solution}</p>
                </section>
                <section>
                  <h3>Engineering decisions</h3>
                  <ul className="decision-list">
                    {project.decisions.map((decision) => (
                      <li key={decision.title}>
                        <strong>{decision.title}</strong>
                        <p>{decision.detail}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              <div className="modal-col">
                <section>
                  <h3>Architecture</h3>
                  <ol className="arch-flow">
                    {project.architecture.map((step, index) => (
                      <li key={step.label}>
                        <span className="arch-idx mono">{String(index + 1).padStart(2, "0")}</span>
                        <div>
                          <strong>{step.label}</strong>
                          <p>{step.note}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
                <section>
                  <h3>Main features</h3>
                  <ul className="feature-list">
                    {project.features.map((feature) => (
                      <li key={feature}>
                        <Check aria-hidden="true" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </section>
                <section>
                  <h3>Technology stack</h3>
                  <div className="stack-grid">
                    {project.stack.map((item) => (
                      <div key={item.name} className="stack-item">
                        <strong>{item.name}</strong>
                        <span>{item.role}</span>
                      </div>
                    ))}
                  </div>
                </section>
                <section>
                  <h3>Future improvements</h3>
                  <ul className="future-list">
                    {project.future.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
              </div>
            </div>

            <footer className="modal-foot">
              <div className="tags">
                {project.tags.map((tag) => (
                  <span className="tag" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
              <a
                className="btn btn-primary"
                href={project.repo}
                target="_blank"
                rel="noopener noreferrer"
              >
                View on GitHub <ArrowUpRight aria-hidden="true" />
              </a>
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
