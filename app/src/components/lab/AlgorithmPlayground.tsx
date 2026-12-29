import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Play, RotateCcw } from "lucide-react";

type Mode = "dijkstra" | "traversal" | "heap" | "sort";

const G_NODES = [
  { id: "A", x: 10, y: 32 },
  { id: "B", x: 28, y: 14 },
  { id: "C", x: 30, y: 56 },
  { id: "D", x: 52, y: 28 },
  { id: "E", x: 50, y: 68 },
  { id: "F", x: 72, y: 16 },
  { id: "G", x: 74, y: 52 },
  { id: "H", x: 90, y: 36 },
];

const G_EDGES: [string, string, number][] = [
  ["A", "B", 4],
  ["A", "C", 2],
  ["B", "C", 1],
  ["B", "D", 5],
  ["C", "D", 8],
  ["C", "E", 6],
  ["D", "E", 2],
  ["D", "F", 6],
  ["D", "G", 3],
  ["E", "G", 2],
  ["F", "G", 1],
  ["F", "H", 4],
  ["G", "H", 5],
];

const NODE_IDS = G_NODES.map((node) => node.id);
const NODE_MAP = Object.fromEntries(G_NODES.map((node) => [node.id, node]));

const ADJ: Record<string, [string, number][]> = {};
NODE_IDS.forEach((id) => {
  ADJ[id] = [];
});
G_EDGES.forEach(([a, b, weight]) => {
  ADJ[a].push([b, weight]);
  ADJ[b].push([a, weight]);
});

type DijkstraFrame = {
  visited: string[];
  current: string | null;
  dist: Record<string, number>;
  path?: string[];
};

type TravFrame = { visited: string[]; current: string; order: string[] };

function dijkstraFrames(start: string, target: string): DijkstraFrame[] {
  const dist: Record<string, number> = {};
  const prev: Record<string, string | undefined> = {};
  NODE_IDS.forEach((id) => {
    dist[id] = Infinity;
    prev[id] = undefined;
  });
  dist[start] = 0;
  const visited = new Set<string>();
  const frames: DijkstraFrame[] = [];

  while (true) {
    let current: string | null = null;
    let best = Infinity;
    for (const id of NODE_IDS) {
      if (!visited.has(id) && dist[id] < best) {
        best = dist[id];
        current = id;
      }
    }
    if (!current) break;
    visited.add(current);
    frames.push({ visited: [...visited], current, dist: { ...dist } });
    if (current === target) break;
    for (const [next, weight] of ADJ[current]) {
      if (!visited.has(next) && dist[current] + weight < dist[next]) {
        dist[next] = dist[current] + weight;
        prev[next] = current;
      }
    }
  }

  if (frames.length && dist[target] !== Infinity) {
    const path: string[] = [];
    let node: string | undefined = target;
    while (node) {
      path.unshift(node);
      node = prev[node];
    }
    frames[frames.length - 1] = { ...frames[frames.length - 1], path };
  }
  return frames;
}

function traversalFrames(start: string, kind: "bfs" | "dfs"): TravFrame[] {
  const frames: TravFrame[] = [];
  const seen = new Set<string>([start]);
  const order: string[] = [];

  if (kind === "bfs") {
    const queue = [start];
    while (queue.length) {
      const current = queue.shift() as string;
      order.push(current);
      frames.push({ visited: [...order], current, order: [...order] });
      for (const [next] of [...ADJ[current]].sort((a, b) => a[0].localeCompare(b[0]))) {
        if (!seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
  } else {
    const stack = [start];
    while (stack.length) {
      const current = stack.pop() as string;
      order.push(current);
      frames.push({ visited: [...order], current, order: [...order] });
      for (const [next] of [...ADJ[current]].sort((a, b) => b[0].localeCompare(a[0]))) {
        if (!seen.has(next)) {
          seen.add(next);
          stack.push(next);
        }
      }
    }
  }
  return frames;
}

type SortKind = "bubble" | "selection" | "insertion";
type SortFrame = { arr: number[]; compare?: [number, number]; done?: boolean };

function sortFrames(kind: SortKind, input: number[]): SortFrame[] {
  const arr = [...input];
  const frames: SortFrame[] = [];
  const n = arr.length;

  if (kind === "bubble") {
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < n - 1 - i; j++) {
        frames.push({ arr: [...arr], compare: [j, j + 1] });
        if (arr[j] > arr[j + 1]) [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
      }
    }
  } else if (kind === "selection") {
    for (let i = 0; i < n - 1; i++) {
      let min = i;
      for (let j = i + 1; j < n; j++) {
        frames.push({ arr: [...arr], compare: [min, j] });
        if (arr[j] < arr[min]) min = j;
      }
      if (min !== i) [arr[i], arr[min]] = [arr[min], arr[i]];
    }
  } else {
    for (let i = 1; i < n; i++) {
      let j = i;
      while (j > 0) {
        frames.push({ arr: [...arr], compare: [j - 1, j] });
        if (arr[j - 1] > arr[j]) {
          [arr[j - 1], arr[j]] = [arr[j], arr[j - 1]];
          j--;
        } else {
          break;
        }
      }
    }
  }
  frames.push({ arr: [...arr], done: true });
  return frames;
}

class MinHeap {
  data: number[] = [];

  insert(value: number) {
    this.data.push(value);
    let index = this.data.length - 1;
    let swaps = 0;
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.data[parent] <= this.data[index]) break;
      [this.data[parent], this.data[index]] = [this.data[index], this.data[parent]];
      index = parent;
      swaps += 1;
    }
    return swaps;
  }

  extractMin(): number | null {
    if (!this.data.length) return null;
    const min = this.data[0];
    const last = this.data.pop() as number;
    if (this.data.length) {
      this.data[0] = last;
      let index = 0;
      while (true) {
        const left = index * 2 + 1;
        const right = left + 1;
        let smallest = index;
        if (left < this.data.length && this.data[left] < this.data[smallest]) smallest = left;
        if (right < this.data.length && this.data[right] < this.data[smallest]) smallest = right;
        if (smallest === index) break;
        [this.data[index], this.data[smallest]] = [this.data[smallest], this.data[index]];
        index = smallest;
      }
    }
    return min;
  }
}

function randomArray() {
  return Array.from({ length: 10 }, () => Math.floor(Math.random() * 80) + 12);
}

const SUB_TABS: [Mode, string][] = [
  ["dijkstra", "Dijkstra"],
  ["traversal", "Graph traversal"],
  ["heap", "Priority queue"],
  ["sort", "Sorting"],
];

export default function AlgorithmPlayground() {
  const [mode, setMode] = useState<Mode>("dijkstra");
  const [start, setStart] = useState("A");
  const [target, setTarget] = useState("H");
  const [travKind, setTravKind] = useState<"bfs" | "dfs">("bfs");
  const [graphFrame, setGraphFrame] = useState<DijkstraFrame | null>(null);
  const [travFrame, setTravFrame] = useState<TravFrame | null>(null);
  const [graphLog, setGraphLog] = useState("Click a node to change the target, then run.");
  const intervalRef = useRef<number | null>(null);

  const stopPlayback = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };
  useEffect(() => stopPlayback, []);

  const runDijkstra = () => {
    stopPlayback();
    setTravFrame(null);
    const frames = dijkstraFrames(start, target);
    if (!frames.length) return;
    setGraphFrame(frames[0]);
    setGraphLog(`Running Dijkstra from ${start} to ${target}…`);
    let index = 0;
    intervalRef.current = window.setInterval(() => {
      index += 1;
      if (index >= frames.length) {
        stopPlayback();
        const last = frames[frames.length - 1];
        setGraphFrame(last);
        const cost = last.dist[target];
        setGraphLog(
          last.path && cost !== Infinity
            ? `Shortest path: ${last.path.join(" → ")} · total cost ${cost}`
            : `No path from ${start} to ${target}.`
        );
        return;
      }
      setGraphFrame(frames[index]);
    }, 620);
  };

  const runTraversal = () => {
    stopPlayback();
    setGraphFrame(null);
    const frames = traversalFrames(start, travKind);
    if (!frames.length) return;
    setTravFrame(frames[0]);
    setGraphLog(`Running ${travKind.toUpperCase()} from ${start}…`);
    let index = 0;
    intervalRef.current = window.setInterval(() => {
      index += 1;
      if (index >= frames.length) {
        stopPlayback();
        const last = frames[frames.length - 1];
        setTravFrame(last);
        setGraphLog(`${travKind.toUpperCase()} order: ${last.order.join(" → ")}`);
        return;
      }
      setTravFrame(frames[index]);
    }, 620);
  };

  const clickNode = (id: string) => {
    stopPlayback();
    setGraphFrame(null);
    setTravFrame(null);
    if (mode === "dijkstra") {
      setTarget(id);
      setGraphLog(`Target set to ${id}. Run Dijkstra to find the shortest path from ${start}.`);
    } else {
      setStart(id);
      setGraphLog(`Start node set to ${id}. Run traversal to visit the graph.`);
    }
  };

  /* Priority queue */
  const heapRef = useRef(new MinHeap());
  const [heapArr, setHeapArr] = useState<number[]>([]);
  const [heapInput, setHeapInput] = useState("7");
  const [heapLog, setHeapLog] = useState("Insert values or extract the minimum.");

  const insertHeap = () => {
    const value = Math.trunc(Number(heapInput));
    if (!Number.isFinite(value)) return;
    const swaps = heapRef.current.insert(value);
    setHeapArr([...heapRef.current.data]);
    setHeapLog(
      `Insert ${value}: sifted up with ${swaps} swap${swaps === 1 ? "" : "s"}. Size is ${
        heapRef.current.data.length
      }.`
    );
    setHeapInput(String(Math.floor(Math.random() * 90) + 5));
  };

  const extractHeap = () => {
    const min = heapRef.current.extractMin();
    if (min === null) {
      setHeapLog("Heap is empty. Insert a value first.");
      return;
    }
    setHeapArr([...heapRef.current.data]);
    setHeapLog(`Extract min: ${min}. Root sifted down. Size is now ${heapRef.current.data.length}.`);
  };

  /* Sorting */
  const [sortKind, setSortKind] = useState<SortKind>("bubble");
  const [sortBase, setSortBase] = useState<number[]>(randomArray);
  const [sortFrame, setSortFrame] = useState<SortFrame | null>(null);
  const [sorting, setSorting] = useState(false);
  const [sortLog, setSortLog] = useState("Pick an algorithm and press Run.");

  const runSort = () => {
    stopPlayback();
    const frames = sortFrames(sortKind, sortBase);
    setSorting(true);
    setSortFrame(frames[0]);
    setSortLog(`Running ${sortKind} sort on ${sortBase.length} values…`);
    let index = 0;
    intervalRef.current = window.setInterval(() => {
      index += 1;
      if (index >= frames.length) {
        stopPlayback();
        setSortFrame(frames[frames.length - 1]);
        setSorting(false);
        setSortLog(
          `${sortKind.charAt(0).toUpperCase() + sortKind.slice(1)} sort finished in ${
            frames.length - 1
          } steps.`
        );
        return;
      }
      setSortFrame(frames[index]);
    }, 110);
  };

  const randomizeSort = () => {
    stopPlayback();
    setSorting(false);
    setSortBase(randomArray());
    setSortFrame(null);
    setSortLog("New random values. Pick an algorithm and press Run.");
  };

  const currentGraph = graphFrame ?? travFrame;
  const path = graphFrame?.path;
  const onPath = (a: string, b: string) => {
    if (!path) return false;
    for (let i = 0; i < path.length - 1; i++) {
      if ((path[i] === a && path[i + 1] === b) || (path[i] === b && path[i + 1] === a)) return true;
    }
    return false;
  };

  const displaySort = sortFrame?.arr ?? sortBase;
  const sortMax = Math.max(...displaySort);

  return (
    <div className="exp">
      <div className="exp-head">
        <div>
          <span className="mono exp-kicker">RAPIDAID · DSA</span>
          <h3>Algorithm Playground</h3>
        </div>
        <div className="algo-tabs" role="tablist" aria-label="Algorithm playground modes">
          {SUB_TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              className={`lab-pill ${mode === id ? "active" : ""}`}
              onClick={() => {
                stopPlayback();
                setMode(id);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {(mode === "dijkstra" || mode === "traversal") && (
        <div className="algo-grid">
          <div className="lab-card">
            <div className="algo-controls">
              {mode === "dijkstra" ? (
                <div className="lab-pills">
                  <span className="lab-pill static">Start: {start}</span>
                  <span className="lab-pill static">Target: {target}</span>
                </div>
              ) : (
                <div className="lab-pills">
                  <span className="lab-pill static">Start: {start}</span>
                  <button
                    type="button"
                    className={`lab-pill ${travKind === "bfs" ? "active" : ""}`}
                    onClick={() => setTravKind("bfs")}
                  >
                    BFS
                  </button>
                  <button
                    type="button"
                    className={`lab-pill ${travKind === "dfs" ? "active" : ""}`}
                    onClick={() => setTravKind("dfs")}
                  >
                    DFS
                  </button>
                </div>
              )}
              <button
                type="button"
                className="btn btn-primary exp-run"
                onClick={() => (mode === "dijkstra" ? runDijkstra() : runTraversal())}
              >
                <Play aria-hidden="true" /> Run
              </button>
            </div>

            <svg viewBox="0 0 100 80" className="graph-svg" role="img" aria-label="Weighted graph">
              {G_EDGES.map(([a, b, weight]) => {
                const nodeA = NODE_MAP[a];
                const nodeB = NODE_MAP[b];
                return (
                  <g key={`${a}-${b}`}>
                    <line
                      x1={nodeA.x}
                      y1={nodeA.y}
                      x2={nodeB.x}
                      y2={nodeB.y}
                      className={`graph-edge ${onPath(a, b) ? "on-path" : ""}`}
                    />
                    <text
                      x={(nodeA.x + nodeB.x) / 2}
                      y={(nodeA.y + nodeB.y) / 2 - 2}
                      textAnchor="middle"
                      className="graph-weight"
                    >
                      {weight}
                    </text>
                  </g>
                );
              })}
              {G_NODES.map((node) => {
                const isCurrent = currentGraph?.current === node.id;
                const isVisited = currentGraph?.visited.includes(node.id) ?? false;
                const isStart = node.id === start;
                const isTarget = mode === "dijkstra" && node.id === target;
                return (
                  <g
                    key={node.id}
                    className={`graph-node ${isCurrent ? "current" : ""} ${
                      isVisited ? "visited" : ""
                    } ${isStart ? "start" : ""} ${isTarget ? "target" : ""}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`Node ${node.id}${isStart ? " (start)" : ""}${
                      isTarget ? " (target)" : ""
                    }`}
                    onClick={() => clickNode(node.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        clickNode(node.id);
                      }
                    }}
                  >
                    <circle cx={node.x} cy={node.y} r="4.8" className="graph-node-circle" />
                    <text
                      x={node.x}
                      y={node.y + 1.3}
                      textAnchor="middle"
                      className="graph-node-label"
                    >
                      {node.id}
                    </text>
                  </g>
                );
              })}
            </svg>
            <p className="lab-foot-note">
              {mode === "dijkstra"
                ? "Click any node to set the target. Edge labels are weights."
                : "Click any node to set the start. BFS and DFS both read the same graph."}
            </p>
          </div>

          <div className="lab-card">
            <span className="lab-card-title mono">
              {mode === "dijkstra" ? "DISTANCES" : "TRAVERSAL ORDER"}
            </span>
            {mode === "dijkstra" ? (
              <div className="dist-list">
                {NODE_IDS.map((id) => {
                  const value = graphFrame?.dist?.[id];
                  const label = value === undefined || value === Infinity ? "∞" : String(value);
                  return (
                    <span
                      key={id}
                      className={`dist-chip mono ${graphFrame?.current === id ? "current" : ""}`}
                    >
                      {id}: {label}
                    </span>
                  );
                })}
              </div>
            ) : (
              <div className="dist-list">
                {(travFrame?.order ?? []).map((id, index) => (
                  <span key={id} className="dist-chip mono">
                    {index + 1}. {id}
                  </span>
                ))}
                {!travFrame && <span className="lab-empty">Run a traversal to see the order.</span>}
              </div>
            )}
            <pre className="lab-log mono" aria-live="polite">
              {graphLog}
            </pre>
          </div>
        </div>
      )}

      {mode === "heap" && (
        <div className="algo-grid">
          <div className="lab-card">
            <div className="algo-controls">
              <label className="field heap-field">
                <span>Value</span>
                <input
                  className="lab-select mono"
                  type="number"
                  value={heapInput}
                  onChange={(event) => setHeapInput(event.target.value)}
                />
              </label>
              <button type="button" className="btn btn-primary exp-run" onClick={insertHeap}>
                Insert
              </button>
              <button type="button" className="lab-pill" onClick={extractHeap}>
                Extract min
              </button>
            </div>
            <div
              className="heap-tree"
              style={
                {
                  height: `${
                    (heapArr.length ? Math.floor(Math.log2(heapArr.length - 1 + 1)) + 1 : 1) * 74
                  }px`,
                } as CSSProperties
              }
            >
              {heapArr.map((value, index) => {
                const depth = Math.floor(Math.log2(index + 1));
                const levelStart = Math.pow(2, depth) - 1;
                const position = (index - levelStart + 0.5) / Math.pow(2, depth);
                return (
                  <span
                    key={`${index}-${value}`}
                    className="heap-node mono"
                    style={{ left: `${position * 100}%`, top: `${depth * 74}px` }}
                  >
                    {value}
                  </span>
                );
              })}
              {heapArr.length === 0 && <p className="lab-empty">Empty heap. Insert a value.</p>}
            </div>
            <p className="lab-foot-note">Min-heap stored in an array: parent at i, children at 2i+1 and 2i+2.</p>
          </div>
          <div className="lab-card">
            <span className="lab-card-title mono">HEAP STATE</span>
            <pre className="lab-log mono">[{heapArr.join(", ")}]</pre>
            <pre className="lab-log mono" aria-live="polite">
              {heapLog}
            </pre>
          </div>
        </div>
      )}

      {mode === "sort" && (
        <div className="algo-grid">
          <div className="lab-card">
            <div className="algo-controls">
              <div className="lab-pills">
                {(["bubble", "selection", "insertion"] as SortKind[]).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    className={`lab-pill ${sortKind === kind ? "active" : ""}`}
                    onClick={() => {
                      stopPlayback();
                      setSortKind(kind);
                      setSortFrame(null);
                      setSorting(false);
                      setSortLog(`${kind} sort selected. Press Run.`);
                    }}
                  >
                    {kind}
                  </button>
                ))}
              </div>
              <button type="button" className="btn btn-primary exp-run" onClick={runSort} disabled={sorting}>
                <Play aria-hidden="true" /> {sorting ? "Sorting…" : "Run"}
              </button>
              <button type="button" className="lab-pill" onClick={randomizeSort} disabled={sorting}>
                <RotateCcw aria-hidden="true" /> Randomize
              </button>
            </div>
            <div className="sort-bars" role="img" aria-label="Sorting bars">
              {displaySort.map((value, index) => (
                <div
                  key={index}
                  className={`sort-bar ${
                    sortFrame?.compare?.includes(index) ? "compare" : ""
                  } ${sortFrame?.done ? "done" : ""}`}
                  style={{ height: `${(value / sortMax) * 100}%` }}
                >
                  <span className="mono">{value}</span>
                </div>
              ))}
            </div>
            <p className="lab-foot-note">Compare steps highlight in amber; sorted bars fill with the accent gradient.</p>
          </div>
          <div className="lab-card">
            <span className="lab-card-title mono">STATE</span>
            <pre className="lab-log mono">[{displaySort.join(", ")}]</pre>
            <pre className="lab-log mono" aria-live="polite">
              {sortLog}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
