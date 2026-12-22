import { useEffect, useRef, useState } from "react";
import { RotateCcw, Send } from "lucide-react";

type Mode = "healthy" | "flaky" | "down";
type AttemptStatus = "sending" | "ok" | "fail";
type Attempt = {
  n: number;
  status: AttemptStatus;
  code?: number;
  latency?: number;
  backoffMs?: number;
};

const MAX_ATTEMPTS = 4;

const PAYLOAD = {
  id: "evt_98a1",
  type: "order.created",
  data: { orderId: 840, total: 128.4 },
};

const MODES: { id: Mode; label: string }[] = [
  { id: "healthy", label: "Healthy endpoint (200)" },
  { id: "flaky", label: "Flaky endpoint (503 twice)" },
  { id: "down", label: "Down endpoint (503 always)" },
];

async function hmacHex(secret: string, payload: string) {
  if (!window.crypto?.subtle) return "unavailable";
  try {
    const encoder = new TextEncoder();
    const key = await window.crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const signature = await window.crypto.subtle.sign("HMAC", key, encoder.encode(payload));
    return Array.from(new Uint8Array(signature))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return "unavailable";
  }
}

export default function WebhookSimulator() {
  const [mode, setMode] = useState<Mode>("flaky");
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [log, setLog] = useState<string[]>([
    "Ready. Send an event to watch the delivery timeline.",
  ]);
  const [signature, setSignature] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<"idle" | "delivered" | "exhausted">("idle");
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  useEffect(() => clearTimers, []);

  const pushLog = (line: string) => setLog((prev) => [...prev, line]);

  const send = async () => {
    clearTimers();
    setBusy(true);
    setAttempts([]);
    setLog([]);
    setResult("idle");
    setSignature("");

    const payload = JSON.stringify(PAYLOAD);
    const sig = await hmacHex("whsec_demo_secret", payload);
    setSignature(sig);

    const activeMode = mode;
    const failCount = activeMode === "healthy" ? 0 : activeMode === "flaky" ? 2 : MAX_ATTEMPTS;

    const after = (ms: number, fn: () => void) => {
      timers.current.push(window.setTimeout(fn, ms));
    };

    pushLog("[ingest] Event evt_98a1 accepted and queued.");
    pushLog(`[sign] X-HookFlow-Signature: sha256=${sig.slice(0, 12)}…`);

    const attempt = (n: number) => {
      setAttempts((prev) => [...prev, { n, status: "sending" }]);
      pushLog(`[deliver] POST #${n} → https://api.example.dev/hooks`);
      after(520, () => {
        const ok = n > failCount;
        const code = ok ? 200 : 503;
        const latency = 90 + Math.floor(Math.random() * 120);
        setAttempts((prev) =>
          prev.map((item) =>
            item.n === n ? { ...item, status: ok ? "ok" : "fail", code, latency } : item
          )
        );

        if (ok) {
          pushLog(`[deliver] Attempt #${n} → ${code} OK. Event marked delivered.`);
          setResult("delivered");
          setBusy(false);
          return;
        }
        if (n >= MAX_ATTEMPTS) {
          pushLog(
            `[deliver] Attempt #${n} → ${code}. Retries exhausted. Event kept in the failure log.`
          );
          setResult("exhausted");
          setBusy(false);
          return;
        }
        const wait = 500 * Math.pow(2, n - 1);
        pushLog(
          `[retry] Attempt #${n} failed with ${code}. Backoff ${wait} ms before attempt #${n + 1}.`
        );
        setAttempts((prev) =>
          prev.map((item) => (item.n === n ? { ...item, backoffMs: wait } : item))
        );
        after(wait, () => attempt(n + 1));
      });
    };

    attempt(1);
  };

  const reset = () => {
    clearTimers();
    setAttempts([]);
    setLog(["Ready. Send an event to watch the delivery timeline."]);
    setSignature("");
    setBusy(false);
    setResult("idle");
  };

  return (
    <div className="exp">
      <div className="exp-head">
        <div>
          <span className="mono exp-kicker">HOOKFLOW · DELIVERY WORKER</span>
          <h3>Webhook Reliability Simulator</h3>
        </div>
        <div className="exp-actions">
          <button type="button" className="lab-pill" onClick={reset}>
            <RotateCcw aria-hidden="true" /> Reset
          </button>
          <button
            className="btn btn-primary exp-run"
            type="button"
            onClick={() => void send()}
            disabled={busy}
          >
            <Send aria-hidden="true" /> {busy ? "Delivering…" : "Send event"}
          </button>
        </div>
      </div>

      <div className="hook-grid">
        <div className="lab-card">
          <span className="lab-card-title mono">OUTBOUND REQUEST</span>
          <label className="field">
            <span>Endpoint behaviour</span>
            <select
              className="lab-select mono"
              value={mode}
              disabled={busy}
              onChange={(event) => setMode(event.target.value as Mode)}
            >
              {MODES.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <pre className="lab-log mono">{JSON.stringify(PAYLOAD, null, 2)}</pre>
          <div className="sig-row mono">
            <span className="sig-label">HMAC-SHA256</span>
            <code>
              {signature ? `sha256=${signature.slice(0, 26)}…` : "computed when you send"}
            </code>
          </div>
        </div>

        <div className="lab-card">
          <span className="lab-card-title mono">DELIVERY TIMELINE</span>
          <ol className="attempts">
            {attempts.map((item) => (
              <li key={item.n} className={`attempt ${item.status}`}>
                <span className="attempt-n mono">#{item.n}</span>
                <span className="attempt-state">
                  {item.status === "sending"
                    ? "Sending…"
                    : item.status === "ok"
                    ? "Delivered"
                    : "Failed"}
                </span>
                {item.latency !== undefined && (
                  <span className="attempt-latency mono">{item.latency} ms</span>
                )}
                {item.code !== undefined && (
                  <span className={`attempt-code mono ${item.code >= 500 ? "bad" : "good"}`}>
                    {item.code}
                  </span>
                )}
                {item.backoffMs !== undefined && (
                  <span className="attempt-backoff mono">backoff {item.backoffMs} ms</span>
                )}
              </li>
            ))}
            {attempts.length === 0 && (
              <li className="lab-empty">Attempts appear here as the worker retries.</li>
            )}
          </ol>
          {result !== "idle" && (
            <p className={`exp-result mono ${result}`}>
              {result === "delivered"
                ? "Delivered · idempotency key locked."
                : "Retries exhausted · event logged for review."}
            </p>
          )}
          <pre className="lab-log mono" aria-live="polite">
            {log.join("\n")}
          </pre>
          <p className="lab-foot-note">
            Signatures are real HMAC-SHA256 values from your browser. Latency numbers are simulated.
          </p>
        </div>
      </div>
    </div>
  );
}
