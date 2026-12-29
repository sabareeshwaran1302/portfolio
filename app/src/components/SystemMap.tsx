import { useState } from "react";

type MapNode = {
  id: string;
  label: string;
  x: number;
  y: number;
  note: string;
};

const NODES: MapNode[] = [
  {
    id: "api",
    label: "Backend APIs",
    x: 50,
    y: 10,
    note: "FastAPI and Node.js services expose the monitoring and delivery endpoints for QueryLens and HookFlow.",
  },
  {
    id: "queue",
    label: "Queues",
    x: 88,
    y: 32,
    note: "Worker queues and idempotency keys keep deliveries ordered and safe to retry.",
  },
  {
    id: "db",
    label: "PostgreSQL",
    x: 82,
    y: 78,
    note: "Query statistics, snapshots and AST-guarded read-only EXPLAIN plans.",
  },
  {
    id: "cache",
    label: "Redis",
    x: 50,
    y: 92,
    note: "Broker and fast storage behind scheduled snapshot jobs.",
  },
  {
    id: "worker",
    label: "Workers",
    x: 16,
    y: 74,
    note: "Celery snapshots, webhook retries with exponential backoff and page monitors.",
  },
  {
    id: "tools",
    label: "Dev tools",
    x: 12,
    y: 30,
    note: "Monitoring scripts, CLI checks and small fixes contributed to open-source projects.",
  },
];

const EDGES: [string, string][] = [
  ["tools", "api"],
  ["api", "queue"],
  ["queue", "db"],
  ["db", "cache"],
  ["cache", "worker"],
  ["worker", "tools"],
  ["api", "db"],
  ["queue", "worker"],
];

const NODE_MAP = Object.fromEntries(NODES.map((node) => [node.id, node]));

export default function SystemMap() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = activeId ? NODE_MAP[activeId] : null;

  return (
    <div className="sysmap">
      <div className="sysmap-canvas">
        <svg viewBox="0 0 100 100" className="sysmap-lines" aria-hidden="true">
          {EDGES.map(([from, to]) => {
            const a = NODE_MAP[from];
            const b = NODE_MAP[to];
            const lit = activeId === from || activeId === to;
            return (
              <line
                key={`${from}-${to}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={`sysmap-line ${lit ? "lit" : ""}`}
              />
            );
          })}
        </svg>

        <div className="sysmap-core" aria-hidden="true">
          <span className="mono">CORE</span>
          <strong>
            Reliable
            <br />
            software
          </strong>
        </div>

        {NODES.map((node) => (
          <button
            key={node.id}
            type="button"
            className={`sysmap-node ${activeId === node.id ? "active" : ""}`}
            style={{ left: `${node.x}%`, top: `${node.y}%` }}
            onPointerEnter={() => setActiveId(node.id)}
            onPointerLeave={() => setActiveId((current) => (current === node.id ? null : current))}
            onFocus={() => setActiveId(node.id)}
            onBlur={() => setActiveId((current) => (current === node.id ? null : current))}
            data-cursor="FOCUS"
          >
            <span className="sysmap-dot" aria-hidden="true" />
            {node.label}
          </button>
        ))}
      </div>

      <p className="sysmap-note" aria-live="polite">
        {active ? (
          <>
            <strong>{active.label}</strong> {active.note}
          </>
        ) : (
          "Six services, one goal: software that stays correct when things fail. Hover or focus a node."
        )}
      </p>
    </div>
  );
}
