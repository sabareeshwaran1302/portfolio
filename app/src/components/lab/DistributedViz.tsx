import { useEffect, useRef, useState } from "react";
import { Send, Zap } from "lucide-react";

type NodeId = "api" | "queue" | "workerA" | "workerB" | "db";
type Msg = { id: number; node: NodeId; status: "moving" | "retrying" | "done" };

const NODES: Record<NodeId, { label: string; x: number; y: number }> = {
  api: { label: "API", x: 10, y: 50 },
  queue: { label: "Queue", x: 35, y: 50 },
  workerA: { label: "Worker A", x: 62, y: 22 },
  workerB: { label: "Worker B", x: 62, y: 78 },
  db: { label: "PostgreSQL", x: 89, y: 50 },
};

const EDGES: [NodeId, NodeId][] = [
  ["api", "queue"],
  ["queue", "workerA"],
  ["queue", "workerB"],
  ["workerA", "db"],
  ["workerB", "db"],
];

export default function DistributedViz() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [log, setLog] = useState<string[]>(["Ready. Send a request to watch it move through the system."]);
  const [failArmed, setFailArmed] = useState(false);
  const failRef = useRef(false);
  const idRef = useRef(0);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  useEffect(() => clearTimers, []);

  const pushLog = (line: string) => setLog((prev) => [...prev, line].slice(-9));
  const after = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  const move = (id: number, node: NodeId, status: Msg["status"] = "moving") => {
    setMessages((prev) => prev.map((msg) => (msg.id === id ? { ...msg, node, status } : msg)));
  };

  const send = () => {
    const id = ++idRef.current;
    const worker: NodeId = id % 2 === 1 ? "workerA" : "workerB";
    const workerName = worker === "workerA" ? "Worker A" : "Worker B";
    const shouldFail = failRef.current;
    failRef.current = false;
    setFailArmed(false);

    setMessages((prev) => [...prev, { id, node: "api", status: "moving" }]);
    pushLog(`[api] POST /events → 202 Accepted (msg #${id})`);

    after(520, () => {
      move(id, "queue");
      pushLog(`[queue] Message #${id} enqueued.`);
    });
    after(1040, () => {
      move(id, worker);
      pushLog(`[${workerName}] Message #${id} picked up.`);
    });

    const process = (attempt: number) => {
      after(980, () => {
        if (shouldFail && attempt === 1) {
          pushLog(`[${workerName}] Message #${id} failed. Sending back to the queue.`);
          move(id, "queue", "retrying");
          after(520, () => {
            move(id, worker);
            pushLog(`[queue] Redelivered message #${id} to ${workerName}.`);
          });
          process(2);
          return;
        }
        move(id, "db");
        pushLog(`[${workerName}] Message #${id} processed. Writing result.`);
        after(620, () => {
          pushLog(`[db] Row committed for message #${id}.`);
          setMessages((prev) =>
            prev.map((msg) => (msg.id === id ? { ...msg, status: "done" } : msg))
          );
          after(520, () => setMessages((prev) => prev.filter((msg) => msg.id !== id)));
        });
      });
    };

    process(1);
  };

  return (
    <div className="exp">
      <div className="exp-head">
        <div>
          <span className="mono exp-kicker">QUEUE · WORKER · STORE</span>
          <h3>Distributed Systems Visualization</h3>
        </div>
        <div className="exp-actions">
          <button
            type="button"
            className={`lab-pill danger ${failArmed ? "active" : ""}`}
            aria-pressed={failArmed}
            onClick={() => {
              const next = !failArmed;
              failRef.current = next;
              setFailArmed(next);
            }}
          >
            <Zap aria-hidden="true" /> {failArmed ? "Failure armed" : "Fail next job"}
          </button>
          <button type="button" className="btn btn-primary exp-run" onClick={send}>
            <Send aria-hidden="true" /> Send request
          </button>
        </div>
      </div>

      <div className="dist-grid">
        <div className="lab-card dist-card">
          <div className="dist-map">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="dist-edges"
              aria-hidden="true"
            >
              {EDGES.map(([from, to]) => {
                const a = NODES[from];
                const b = NODES[to];
                return (
                  <line
                    key={`${from}-${to}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
            </svg>
            {Object.entries(NODES).map(([id, node]) => (
              <div
                key={id}
                className="dist-node"
                style={{ left: `${node.x}%`, top: `${node.y}%` }}
              >
                <span className="dist-node-dot" aria-hidden="true" />
                <span className="mono">{node.label}</span>
              </div>
            ))}
            {messages.map((msg) => (
              <span
                key={msg.id}
                className={`dist-msg ${msg.status}`}
                style={{ left: `${NODES[msg.node].x}%`, top: `${NODES[msg.node].y}%` }}
                aria-hidden="true"
              >
                #{msg.id}
              </span>
            ))}
          </div>
          <p className="lab-foot-note">
            Messages slide between nodes. The queue, retry and commit steps are driven by real
            timers.
          </p>
        </div>

        <div className="lab-card">
          <span className="lab-card-title mono">EVENT LOG</span>
          <pre className="lab-log mono" aria-live="polite">
            {log.join("\n")}
          </pre>
        </div>
      </div>
    </div>
  );
}
