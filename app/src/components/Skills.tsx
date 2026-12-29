import { useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { SKILL_GROUPS } from "../data/content";
import Reveal, { EASE } from "./Reveal";

export default function Skills() {
  const [activeId, setActiveId] = useState(SKILL_GROUPS[0].id);
  const active = SKILL_GROUPS.find((group) => group.id === activeId) ?? SKILL_GROUPS[0];
  const reduce = useReducedMotion();
  const count = active.items.length;
  const rx = count <= 3 ? 26 : 34;
  const ry = count <= 3 ? 26 : 31;

  return (
    <section className="section section-tinted" id="skills" aria-labelledby="skills-title">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <span className="kicker">06 / Skills</span>
            <h2 className="section-title" id="skills-title">
              Tools I use to <em>build and learn.</em>
            </h2>
            <p className="section-lead">
              Grouped by area, without scores or percentages. Explore a cluster to see what sits in
              it.
            </p>
          </div>
        </Reveal>

        <div className="skills-layout">
          <div
            className="skill-tabs"
            role="tablist"
            aria-label="Skill categories"
            aria-orientation="vertical"
          >
            {SKILL_GROUPS.map((group, index) => (
              <button
                key={group.id}
                type="button"
                role="tab"
                id={`skill-tab-${group.id}`}
                aria-selected={activeId === group.id}
                aria-controls="skill-panel"
                className={`skill-tab ${activeId === group.id ? "active" : ""}`}
                onClick={() => setActiveId(group.id)}
              >
                <span className="mono">{String(index + 1).padStart(2, "0")}</span>
                <span className="skill-tab-label">{group.label}</span>
                <span className="mono skill-tab-count">{group.items.length}</span>
              </button>
            ))}
          </div>

          <div
            className="skill-panel"
            id="skill-panel"
            role="tabpanel"
            aria-labelledby={`skill-tab-${active.id}`}
          >
            <div className="skill-orbit" key={active.id}>
              <span className="skill-ring skill-ring-1" aria-hidden="true" />
              <span className="skill-ring skill-ring-2" aria-hidden="true" />
              <span className="skill-ring skill-ring-3" aria-hidden="true" />
              <div className="skill-orbit-core">
                <span className="mono">CLUSTER</span>
                <strong>{active.label}</strong>
              </div>
              {active.items.map((item, index) => {
                const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
                return (
                  <span
                    key={item}
                    className="skill-chip"
                    style={
                      {
                        left: `${50 + Math.cos(angle) * rx}%`,
                        top: `${50 + Math.sin(angle) * ry}%`,
                      } as CSSProperties
                    }
                  >
                    <motion.span
                      className="skill-chip-inner"
                      initial={reduce ? false : { opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.45, ease: EASE, delay: index * 0.06 }}
                    >
                      <span className="skill-chip-dot" aria-hidden="true" />
                      {item}
                    </motion.span>
                  </span>
                );
              })}
            </div>
            <p className="skill-note">{active.note}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
