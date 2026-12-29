import { useState } from "react";
import Reveal from "./Reveal";
import QueryVisualizer from "./lab/QueryVisualizer";
import WebhookSimulator from "./lab/WebhookSimulator";
import DistributedViz from "./lab/DistributedViz";
import AlgorithmPlayground from "./lab/AlgorithmPlayground";

const EXPERIMENTS = [
  {
    id: "sql",
    tag: "SQL",
    title: "PostgreSQL Query Visualizer",
    blurb: "Follow a query through parse, AST, validation, plan and execution.",
    render: () => <QueryVisualizer />,
  },
  {
    id: "webhook",
    tag: "HTTP",
    title: "Webhook Reliability Simulator",
    blurb: "Sign, send and retry a delivery with exponential backoff.",
    render: () => <WebhookSimulator />,
  },
  {
    id: "distributed",
    tag: "NET",
    title: "Distributed Systems Visualization",
    blurb: "Send messages through a queue, a worker and a database.",
    render: () => <DistributedViz />,
  },
  {
    id: "algorithms",
    tag: "DSA",
    title: "Algorithm Playground",
    blurb: "Run Dijkstra, graph traversal, a priority queue and sorting.",
    render: () => <AlgorithmPlayground />,
  },
];

export default function Lab() {
  const [activeId, setActiveId] = useState("sql");
  const active = EXPERIMENTS.find((experiment) => experiment.id === activeId) ?? EXPERIMENTS[0];

  return (
    <section className="section section-tinted" id="lab" aria-labelledby="lab-title">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <span className="kicker">04 / Engineering Lab</span>
            <h2 className="section-title" id="lab-title">
              Interactive <em>engineering lab.</em>
            </h2>
            <p className="section-lead">
              Four small, real demos wired to the ideas behind my projects. Inputs change the output,
              and every step is computed in your browser.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.08}>
          <div className="lab-layout">
            <div
              className="lab-nav"
              role="tablist"
              aria-label="Lab experiments"
              aria-orientation="vertical"
            >
              {EXPERIMENTS.map((experiment) => (
                <button
                  key={experiment.id}
                  type="button"
                  role="tab"
                  id={`lab-tab-${experiment.id}`}
                  aria-selected={activeId === experiment.id}
                  aria-controls="lab-panel"
                  className={`lab-tab ${activeId === experiment.id ? "active" : ""}`}
                  onClick={() => setActiveId(experiment.id)}
                >
                  <span className="mono lab-tab-tag">{experiment.tag}</span>
                  <span className="lab-tab-body">
                    <strong>{experiment.title}</strong>
                    <small>{experiment.blurb}</small>
                  </span>
                </button>
              ))}
            </div>

            <div
              className="lab-stage"
              id="lab-panel"
              role="tabpanel"
              aria-labelledby={`lab-tab-${active.id}`}
            >
              {active.render()}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
