import { ArrowUpRight } from "lucide-react";
import { ACADEMIC_TIMELINE, PRACTICE_REPOS } from "../data/content";
import Reveal from "./Reveal";

const SEMESTERS = [
  { label: "Semester 1", gpa: "8.8" },
  { label: "Semester 2", gpa: "9.0" },
];

export default function Academics() {
  return (
    <section className="section section-tinted" id="academics" aria-labelledby="academics-title">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <span className="kicker">07 / Academics</span>
            <h2 className="section-title" id="academics-title">
              Education, practice and <em>community.</em>
            </h2>
            <p className="section-lead">
              My academic record at Madras Institute of Technology, plus the practice that supports
              it.
            </p>
          </div>
        </Reveal>

        <div className="academics-grid">
          <Reveal className="academics-card">
            <span className="kicker">Madras Institute of Technology</span>
            <h3>B.E. Computer Science and Engineering</h3>
            <p className="academics-inst">Anna University · Chennai, Tamil Nadu</p>
            <p className="academics-period mono">2025 – 2029 · Second-year undergraduate</p>

            <div className="gpa-row">
              <div className="gpa-ring" role="img" aria-label="Overall CGPA 8.9 out of 10">
                <svg viewBox="0 0 120 120" aria-hidden="true">
                  <circle cx="60" cy="60" r="52" className="gpa-track" />
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    pathLength={100}
                    strokeDasharray="89 100"
                    className="gpa-fill"
                  />
                </svg>
                <div className="gpa-ring-label">
                  <strong className="mono">8.9</strong>
                  <span className="mono">CGPA / 10</span>
                </div>
              </div>
              <div className="gpa-semesters">
                {SEMESTERS.map((semester) => (
                  <div className="gpa-semester" key={semester.label}>
                    <span>{semester.label}</span>
                    <strong className="mono">{semester.gpa} GPA</strong>
                  </div>
                ))}
                <div className="gpa-semester gpa-total">
                  <span>Overall CGPA</span>
                  <strong className="mono">8.9 / 10</strong>
                </div>
              </div>
            </div>

            <div className="practice-block">
              <span className="mono practice-label">Practice repositories</span>
              <div className="practice-links">
                {PRACTICE_REPOS.map((repo) => (
                  <a
                    key={repo.name}
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="OPEN"
                  >
                    <span>{repo.name}</span>
                    <span className="mono">
                      {repo.note} <ArrowUpRight aria-hidden="true" />
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </Reveal>

          <div className="timeline">
            {ACADEMIC_TIMELINE.map((item, index) => (
              <Reveal key={item.title} delay={index * 0.06} className="timeline-item">
                <span className="timeline-dot" aria-hidden="true" />
                <div className="timeline-head">
                  <span className="mono timeline-period">{item.period}</span>
                  <span className="mono timeline-tag">{item.tag}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
