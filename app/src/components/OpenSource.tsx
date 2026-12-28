import { ArrowUpRight } from "lucide-react";
import { OPEN_SOURCE } from "../data/content";
import Reveal from "./Reveal";

const REPO_COUNT = new Set(OPEN_SOURCE.map((item) => item.repo)).size;

export default function OpenSource() {
  return (
    <section className="section section-tinted" id="opensource" aria-labelledby="oss-title">
      <div className="wrap">
        <div className="section-head section-head-row">
          <Reveal>
            <div>
              <span className="kicker">05 / Open Source</span>
              <h2 className="section-title" id="oss-title">
                Merged <em>upstream.</em>
              </h2>
              <p className="section-lead">
                Small, focused fixes sent to projects I use and read. Every pull request below is
                merged.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="oss-summary mono">
              <span>
                <strong>{OPEN_SOURCE.length}</strong> merged PRs
              </span>
              <span>
                <strong>{REPO_COUNT}</strong> repositories
              </span>
            </div>
          </Reveal>
        </div>

        <ul className="oss-timeline">
          {OPEN_SOURCE.map((item, index) => (
            <li className="oss-item" key={item.url}>
              <Reveal delay={index * 0.05}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="OPEN PR"
                >
                  <span className="oss-marker" aria-hidden="true" />
                  <div className="oss-top">
                    <span className="oss-repo mono">{item.repo}</span>
                    <span className="oss-badge mono">{item.badge}</span>
                  </div>
                  <h3 className="oss-title">{item.title}</h3>
                  <p className="oss-desc">{item.description}</p>
                  <span className="oss-pr mono">
                    PR #{item.pr} <ArrowUpRight aria-hidden="true" />
                  </span>
                </a>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
