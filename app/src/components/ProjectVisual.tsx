export default function ProjectVisual({ id }: { id: string }) {
  if (id === "querylens") {
    return (
      <svg viewBox="0 0 360 200" className="pv-svg" role="img" aria-label="Query plan illustration">
        <text x="18" y="26" className="pv-label">
          EXPLAIN (FORMAT JSON) · READ ONLY
        </text>
        <rect x="18" y="46" width="128" height="9" rx="4.5" className="pv-bar pv-1" />
        <rect x="18" y="68" width="204" height="9" rx="4.5" className="pv-bar pv-2" />
        <rect x="18" y="90" width="96" height="9" rx="4.5" className="pv-bar pv-3" />
        <rect x="18" y="112" width="168" height="9" rx="4.5" className="pv-bar pv-4" />
        <rect x="18" y="134" width="72" height="9" rx="4.5" className="pv-bar pv-5" />
        <g className="pv-node-row">
          <rect x="246" y="52" width="94" height="28" rx="8" className="pv-chip" />
          <text x="293" y="70" textAnchor="middle" className="pv-chip-text">
            AST guard ✓
          </text>
        </g>
        <g className="pv-node-row pv-delay">
          <rect x="246" y="92" width="94" height="28" rx="8" className="pv-chip" />
          <text x="293" y="110" textAnchor="middle" className="pv-chip-text">
            Index Scan
          </text>
        </g>
        <text x="18" y="176" className="pv-foot">
          pg_stat_statements → snapshot → plan
        </text>
      </svg>
    );
  }

  if (id === "hookflow") {
    return (
      <svg viewBox="0 0 360 200" className="pv-svg" role="img" aria-label="Webhook delivery illustration">
        <text x="18" y="26" className="pv-label">
          EVENT → SIGN → DELIVER → RETRY
        </text>
        <line x1="34" y1="100" x2="326" y2="100" className="pv-track" />
        {[34, 132, 230, 326].map((x, index) => (
          <g key={x}>
            <circle cx={x} cy="100" r="9" className="pv-node" />
            <text x={x} y="134" textAnchor="middle" className="pv-chip-text">
              {["event", "hmac", "endpoint", "200"][index]}
            </text>
          </g>
        ))}
        <circle cx="0" cy="100" r="4.5" className="pv-packet" />
        <rect x="232" y="52" width="88" height="28" rx="8" className="pv-chip" />
        <text x="276" y="70" textAnchor="middle" className="pv-chip-text">
          503 ↺ backoff
        </text>
        <text x="18" y="176" className="pv-foot">
          idempotency key · exponential retry
        </text>
      </svg>
    );
  }

  if (id === "later") {
    return (
      <svg viewBox="0 0 360 200" className="pv-svg" role="img" aria-label="Page change detection illustration">
        <text x="18" y="26" className="pv-label">
          PAGE HASH DIFF
        </text>
        <rect x="18" y="44" width="140" height="120" rx="10" className="pv-doc" />
        <rect x="202" y="44" width="140" height="120" rx="10" className="pv-doc" />
        {[64, 80, 96, 112, 128, 144].map((y) => (
          <rect key={y} x="32" y={y} width={y === 112 ? 78 : 112} height="6" rx="3" className="pv-line" />
        ))}
        {[64, 80, 96, 112, 128, 144].map((y) => (
          <rect
            key={`b-${y}`}
            x="216"
            y={y}
            width={y === 96 ? 64 : 112}
            height="6"
            rx="3"
            className={y === 96 ? "pv-line pv-line-hot" : "pv-line"}
          />
        ))}
        <rect x="228" y="54" width="66" height="22" rx="7" className="pv-chip" />
        <text x="261" y="69" textAnchor="middle" className="pv-chip-text">
          DEADLINE
        </text>
        <text x="18" y="186" className="pv-foot">
          fetch → sha-256 hash → diff → remind
        </text>
        <rect x="30" y="152" width="66" height="22" rx="7" className="pv-chip pv-diff-chip" />
        <text x="63" y="167" textAnchor="middle" className="pv-chip-text">
          changed
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 360 200" className="pv-svg" role="img" aria-label="Graph routing illustration">
      <text x="18" y="26" className="pv-label">
        TRIAGE → DIJKSTRA → DISPATCH
      </text>
      <g className="pv-graph">
        <line x1="42" y1="120" x2="104" y2="66" className="pv-edge" />
        <line x1="42" y1="120" x2="120" y2="140" className="pv-edge" />
        <line x1="104" y1="66" x2="178" y2="96" className="pv-edge" />
        <line x1="120" y1="140" x2="178" y2="96" className="pv-edge" />
        <line x1="178" y1="96" x2="240" y2="58" className="pv-edge" />
        <line x1="178" y1="96" x2="252" y2="132" className="pv-edge" />
        <line x1="240" y1="58" x2="314" y2="88" className="pv-edge" />
        <line x1="252" y1="132" x2="314" y2="88" className="pv-edge" />
        <polyline
          points="42,120 120,140 178,96 252,132 314,88"
          className="pv-path"
        />
        {[
          [42, 120],
          [104, 66],
          [120, 140],
          [178, 96],
          [240, 58],
          [252, 132],
          [314, 88],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="7" className="pv-node" />
        ))}
        <circle cx="42" cy="120" r="12" className="pv-ring" />
      </g>
      <text x="18" y="186" className="pv-foot">
        priority heap · shortest path · hospital capacity
      </text>
    </svg>
  );
}
