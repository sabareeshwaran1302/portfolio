import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";

type StageId = "parse" | "ast" | "validate" | "plan" | "execute" | "results";
type StageState = "idle" | "running" | "done" | "error";

const STAGES: { id: StageId; label: string }[] = [
  { id: "parse", label: "Parse" },
  { id: "ast", label: "AST" },
  { id: "validate", label: "Validate" },
  { id: "plan", label: "Plan" },
  { id: "execute", label: "Execute" },
  { id: "results", label: "Results" },
];

const PRESETS = [
  {
    id: "read",
    label: "Read-only SELECT",
    sql: "SELECT id, total FROM orders WHERE user_id = 42 ORDER BY created_at DESC;",
  },
  {
    id: "write",
    label: "Write attempt",
    sql: "UPDATE orders SET total = 0 WHERE id = 7;",
  },
  {
    id: "multi",
    label: "Stacked query",
    sql: "SELECT id FROM orders; DROP TABLE orders;",
  },
];

const WRITE_WORDS = [
  "INSERT",
  "UPDATE",
  "DELETE",
  "DROP",
  "ALTER",
  "TRUNCATE",
  "CREATE",
  "GRANT",
  "REVOKE",
  "MERGE",
  "COPY",
];

type Rows = { columns: string[]; values: string[][] };

type Analysis = {
  error?: { stage: "parse" | "validate"; message: string };
  astLines: string[];
  plan: string[];
  rows?: Rows;
};

function analyze(sql: string): Analysis {
  const text = sql.trim();
  if (!text) {
    return {
      error: { stage: "parse", message: "Enter a SQL statement to analyze." },
      astLines: [],
      plan: [],
    };
  }

  const parts = text
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length > 1) {
    return {
      error: {
        stage: "validate",
        message: `Stacked statements are blocked. Found ${parts.length} statements in one request.`,
      },
      astLines: ["SelectStmt", "└─ only the first statement boundary was parsed"],
      plan: [],
    };
  }

  const statement = parts[0].replace(/\s+/g, " ");
  const firstWord = statement.split(" ")[0].toUpperCase();

  if (firstWord !== "SELECT") {
    const reason = WRITE_WORDS.includes(firstWord)
      ? `${firstWord} is a write or admin statement. Only read-only SELECT statements are allowed.`
      : `Only SELECT statements are supported. Found "${firstWord}".`;
    return {
      error: { stage: "validate", message: reason },
      astLines: ["Statement", `└─ ${firstWord}`],
      plan: [],
    };
  }

  const writeHit = statement.match(
    /\b(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|CREATE|GRANT|REVOKE|MERGE|COPY|INTO)\b/i
  );
  if (writeHit) {
    return {
      error: {
        stage: "validate",
        message: `The statement contains the write keyword "${writeHit[1].toUpperCase()}". Read-only mode blocked it.`,
      },
      astLines: ["SelectStmt", `└─ contains forbidden keyword ${writeHit[1].toUpperCase()}`],
      plan: [],
    };
  }

  const fromMatch = statement.match(/\bFROM\s+([a-zA-Z_][\w.]*)/i);
  if (!fromMatch) {
    return {
      error: { stage: "parse", message: "Could not find a FROM table in the statement." },
      astLines: [],
      plan: [],
    };
  }

  const table = fromMatch[1];
  const columnsPart = statement.slice(6, fromMatch.index).trim();
  const columns =
    columnsPart === "*" || columnsPart === ""
      ? ["id", "total", "status"]
      : columnsPart
          .split(",")
          .map((column) => column.trim())
          .filter(Boolean);

  const whereMatch = statement.match(/\bWHERE\s+([a-zA-Z_]\w*)\s*=\s*('([^']*)'|\d+)/i);
  const where = whereMatch
    ? { column: whereMatch[1], value: whereMatch[3] ?? whereMatch[2] }
    : null;
  const orderMatch = statement.match(/\bORDER\s+BY\s+([a-zA-Z_]\w*)(\s+(ASC|DESC))?/i);
  const limitMatch = statement.match(/\bLIMIT\s+(\d+)/i);
  const limit = Math.min(limitMatch ? Number(limitMatch[1]) : 3, 5);

  const astLines = [
    "SelectStmt",
    `├─ columns: ${columns.join(", ")}`,
    `├─ from: ${table}`,
    `├─ where: ${where ? `${where.column} = ${where.value}` : "none"}`,
    `├─ orderBy: ${
      orderMatch
        ? `${orderMatch[1]}${orderMatch[3] ? ` ${orderMatch[3].toUpperCase()}` : ""}`
        : "none"
    }`,
    `└─ limit: ${limit}`,
  ];

  const costBase = 12 + table.length * 5;
  const plan = [
    where
      ? `Index Scan using idx_${table}_${where.column} on ${table} (cost=0.29..${(
          costBase * 0.8
        ).toFixed(2)} rows=12 width=32)`
      : `Seq Scan on ${table} (cost=0.00..${(costBase * 4).toFixed(2)} rows=${
          costBase * 3
        } width=32)`,
    orderMatch
      ? `Sort (cost=${(costBase * 1.2).toFixed(2)}..${(costBase * 1.4).toFixed(2)} rows=12 width=32) · key: ${
          orderMatch[1]
        }`
      : null,
    `Limit (rows=${limit})`,
  ].filter((line): line is string => Boolean(line));

  const rows: string[][] = Array.from({ length: Math.min(limit, 4) }, (_, index) =>
    columns.map((column, colIndex) => {
      if (where && column === where.column) return where.value;
      if (/id$/i.test(column)) return String(840 + index * 17);
      if (/total|amount|price/i.test(column)) return (72 + index * 41.5).toFixed(2);
      if (/status|state/i.test(column))
        return ["paid", "paid", "pending", "refunded"][(index + colIndex) % 4];
      if (/created|updated|date|time/i.test(column))
        return `2026-12-${String(20 + index).padStart(2, "0")}`;
      return `${column.slice(0, 3)}_${index + 1}`;
    })
  );

  return { astLines, plan, rows: { columns, values: rows } };
}

const IDLE_STAGES: Record<StageId, StageState> = {
  parse: "idle",
  ast: "idle",
  validate: "idle",
  plan: "idle",
  execute: "idle",
  results: "idle",
};

export default function QueryVisualizer() {
  const [sql, setSql] = useState(PRESETS[0].sql);
  const [stages, setStages] = useState<Record<StageId, StageState>>(IDLE_STAGES);
  const [log, setLog] = useState<string[]>([]);
  const [rows, setRows] = useState<Rows | null>(null);
  const [busy, setBusy] = useState(false);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  const run = (source: string) => {
    clearTimers();
    const analysis = analyze(source);
    setStages(IDLE_STAGES);
    setLog([]);
    setRows(null);
    setBusy(true);

    const steps: { stage: StageId; state: "done" | "error"; lines: string[] }[] = [];

    if (analysis.error) {
      if (analysis.error.stage === "parse") {
        steps.push({
          stage: "parse",
          state: "error",
          lines: [`[parse] ${analysis.error.message}`],
        });
      } else {
        steps.push({
          stage: "parse",
          state: "done",
          lines: ["[parse] Statement parsed as SelectStmt."],
        });
        steps.push({ stage: "ast", state: "done", lines: analysis.astLines });
        steps.push({
          stage: "validate",
          state: "error",
          lines: [`[validate] ${analysis.error.message}`],
        });
      }
    } else {
      steps.push({
        stage: "parse",
        state: "done",
        lines: ["[parse] Parsed statement as SelectStmt (read-only AST)."],
      });
      steps.push({ stage: "ast", state: "done", lines: analysis.astLines });
      steps.push({
        stage: "validate",
        state: "done",
        lines: ["[validate] Single read-only SELECT. AST guard passed."],
      });
      steps.push({
        stage: "plan",
        state: "done",
        lines: analysis.plan.map((line) => `[plan] ${line}`),
      });
      steps.push({
        stage: "execute",
        state: "done",
        lines: [
          "[execute] BEGIN TRANSACTION READ ONLY; SET LOCAL statement_timeout = '3000ms';",
          `[execute] ${
            analysis.rows?.values.length ?? 0
          } sample rows returned from the demo dataset. Transaction rolled back.`,
        ],
      });
      steps.push({ stage: "results", state: "done", lines: ["[results] Analysis complete."] });
    }

    const schedule = (index: number) => {
      if (index >= steps.length) {
        setBusy(false);
        return;
      }
      const step = steps[index];
      setStages((prev) => ({ ...prev, [step.stage]: "running" }));
      timers.current.push(
        window.setTimeout(() => {
          setStages((prev) => ({ ...prev, [step.stage]: step.state }));
          setLog((prev) => [...prev, ...step.lines]);
          if (step.stage === "results" && step.state === "done") {
            setRows(analysis.rows ?? null);
          }
          schedule(index + 1);
        }, 380)
      );
    };

    schedule(0);
  };

  useEffect(() => {
    run(PRESETS[0].sql);
    return clearTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="exp">
      <div className="exp-head">
        <div>
          <span className="mono exp-kicker">QUERYLENS · AST GUARD</span>
          <h3>PostgreSQL Query Visualizer</h3>
        </div>
        <button
          className="btn btn-primary exp-run"
          type="button"
          onClick={() => run(sql)}
          disabled={busy}
        >
          <Play aria-hidden="true" /> {busy ? "Running…" : "Analyze & run"}
        </button>
      </div>

      <div className="qv-grid">
        <div className="lab-card">
          <label className="field">
            <span>SQL input</span>
            <textarea
              className="lab-textarea mono"
              rows={5}
              value={sql}
              spellCheck={false}
              onChange={(event) => setSql(event.target.value)}
              aria-label="SQL statement"
            />
          </label>
          <div className="lab-pills">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`lab-pill ${sql === preset.sql ? "active" : ""}`}
                onClick={() => {
                  setSql(preset.sql);
                  run(preset.sql);
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <div className="stage-row">
            {STAGES.map((stage) => (
              <span key={stage.id} className={`stage-pill ${stages[stage.id]}`}>
                <i aria-hidden="true" />
                {stage.label}
              </span>
            ))}
          </div>
          <pre className="lab-log mono" aria-live="polite">
            {log.length ? log.join("\n") : "Ready. Press Analyze & run."}
          </pre>
        </div>

        <div className="lab-card">
          <span className="lab-card-title mono">RESULT SET</span>
          {rows ? (
            <div className="qv-table-wrap">
              <table className="qv-table mono">
                <thead>
                  <tr>
                    {rows.columns.map((column) => (
                      <th key={column}>{column}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.values.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((cell, cellIndex) => (
                        <td key={cellIndex}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="lab-foot-note">
                Sample rows come from a small demo dataset, not a live database.
              </p>
            </div>
          ) : (
            <p className="lab-empty">
              The result table appears after a statement passes validation and runs.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
