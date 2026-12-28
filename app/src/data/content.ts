export type SectionId =
  | "home"
  | "about"
  | "projects"
  | "lab"
  | "opensource"
  | "skills"
  | "academics"
  | "contact";

export const NAV_ITEMS: { id: SectionId; label: string; index: string }[] = [
  { id: "home", label: "Home", index: "01" },
  { id: "about", label: "About", index: "02" },
  { id: "projects", label: "Projects", index: "03" },
  { id: "lab", label: "Engineering Lab", index: "04" },
  { id: "opensource", label: "Open Source", index: "05" },
  { id: "skills", label: "Skills", index: "06" },
  { id: "academics", label: "Academics", index: "07" },
  { id: "contact", label: "Contact", index: "08" },
];

export const profile = {
  name: "Sabareeshwaran V",
  lines: ["SABAREESH", "WARAN V."],
  initials: "SV",
  roles: ["Computer Science Engineer", "Software Developer", "Systems Enthusiast"],
  roleLine: "Computer Science Engineer | Software Developer | Systems Enthusiast",
  tagline:
    "Building reliable software, exploring complex systems and creating meaningful developer tools.",
  location: "Chennai, Tamil Nadu, India",
  timezone: "IST",
  email: "sabareeshwaran2568@gmail.com",
  phone: "+91 63852 53661",
  phoneHref: "tel:+916385253661",
  github: "https://github.com/sabareeshwaran1302",
  githubHandle: "sabareeshwaran1302",
  linkedin: "https://www.linkedin.com/in/sabareeshwaran-v-6890b737a",
  linkedinHandle: "Sabareeshwaran V",
  degree: "B.E. Computer Science and Engineering",
  institution: "Madras Institute of Technology, Anna University",
  institutionShort: "MIT, Anna University",
  academicPeriod: "2025 – 2029",
  level: "Second-year undergraduate",
  cgpa: "8.9",
  bio: "I am Sabareeshwaran V, a second-year Computer Science and Engineering student at Madras Institute of Technology, Anna University, Chennai. I build practical backend software: PostgreSQL observability, reliable webhook delivery, page monitoring automation and graph-based dispatch tools. I learn by implementing, contribute fixes to open-source projects, and care about code that is readable, easy to reason about and hard to break.",
  shortBio:
    "Second-year CSE student at MIT, Anna University. I build backend systems, database tooling and developer utilities, and contribute fixes upstream.",
  status: "Open to internships, backend teams and open-source collaboration",
};

export const STATS: {
  value: number;
  suffix: string;
  decimals?: number;
  label: string;
  note: string;
}[] = [
  { value: 4, suffix: "", label: "Featured projects", note: "Shipped and documented" },
  { value: 5, suffix: "", label: "Merged pull requests", note: "Across 3 repositories" },
  { value: 8.9, suffix: "", decimals: 1, label: "CGPA / 10", note: "Semesters 1 and 2" },
  { value: 3, suffix: "", label: "Practice repositories", note: "DSA, LeetCode and Java" },
];

export const INTERESTS = [
  "Backend Engineering",
  "Database Systems",
  "Software Development",
  "Distributed Systems",
  "Developer Tools",
  "Problem Solving",
  "Open Source Contributions",
];

export const FACTS = [
  { key: "Location", value: "Chennai, India (IST)" },
  { key: "Degree", value: "B.E. Computer Science and Engineering" },
  { key: "Institute", value: "Madras Institute of Technology, Anna University" },
  { key: "Period", value: "2025 – 2029 · Second year" },
  { key: "Focus", value: "Backend · databases · reliability" },
  { key: "Community", value: "NSS student volunteer" },
];

export type ProjectCategory = "systems" | "automation" | "algorithms";

export type Project = {
  id: string;
  number: string;
  name: string;
  tagline: string;
  category: ProjectCategory;
  categoryLabel: string;
  accent: string;
  tags: string[];
  repo: string;
  summary: string;
  overview: string;
  problem: string;
  solution: string;
  features: string[];
  architecture: { label: string; note: string }[];
  decisions: { title: string; detail: string }[];
  stack: { name: string; role: string }[];
  future: string[];
};

export const PROJECTS: Project[] = [
  {
    id: "querylens",
    number: "01",
    name: "QueryLens",
    tagline: "PostgreSQL performance monitoring and query analyzer",
    category: "systems",
    categoryLabel: "Database Observability",
    accent: "#43e0ff",
    tags: ["Python", "FastAPI", "React", "PostgreSQL", "Celery", "Redis"],
    repo: "https://github.com/sabareeshwaran1302/QueryLens",
    summary:
      "Full-stack PostgreSQL observability with historical query snapshots, AST-guarded read-only EXPLAIN and encrypted connection handling.",
    overview:
      "QueryLens is a full-stack PostgreSQL performance monitoring and query analyzer. It collects query workload data, keeps historical snapshots for comparison, and lets developers inspect execution plans without risking writes on a monitored database.",
    problem:
      "Slow queries are difficult to diagnose after the fact. Command-line EXPLAIN runs are easy to get wrong on a production database, and query history in pg_stat_statements is easy to lose between deploys.",
    solution:
      "QueryLens separates its own metadata database from the monitored targets, captures workload snapshots on a schedule, and only runs EXPLAIN after a SQLGlot AST check proves the statement is a single read-only query. The plan runs inside a read-only transaction with a statement timeout.",
    features: [
      "PostgreSQL query observability with pg_stat_statements data",
      "Historical query snapshots for comparison over time",
      "AST-based read-only EXPLAIN safety with SQLGlot",
      "Encrypted database credentials at rest with MultiFernet rotation",
      "SSRF protection on monitored connection targets",
      "Periodic snapshot workers with Celery and Redis",
      "Deduplicated latency regression alerts",
    ],
    architecture: [
      { label: "React UI", note: "Query explorer, snapshot history and plan viewer." },
      { label: "FastAPI REST", note: "Request validation and monitoring API." },
      { label: "SQLGlot AST guard", note: "Rejects writes and stacked statements before EXPLAIN." },
      { label: "Read-only TX", note: "Runs EXPLAIN with a statement timeout and clean rollback." },
      { label: "EXPLAIN JSON", note: "Plan tree returned to the UI for inspection." },
      { label: "Celery + Redis", note: "Scheduled snapshots and regression alerts." },
    ],
    decisions: [
      {
        title: "AST check before EXPLAIN",
        detail:
          "SQLGlot parses each statement first. Only a single read-only SELECT reaches PostgreSQL, so mutations and stacked queries never run.",
      },
      {
        title: "Encrypted credentials at rest",
        detail:
          "Monitored database passwords are encrypted with MultiFernet, which allows key rotation without rewriting every stored connection.",
      },
      {
        title: "Read-only transaction and timeout",
        detail:
          "Every EXPLAIN runs inside BEGIN TRANSACTION READ ONLY with a local statement_timeout, then rolls back.",
      },
      {
        title: "SSRF guard on targets",
        detail:
          "Target hosts are validated against private CIDR ranges before QueryLens opens a connection.",
      },
    ],
    stack: [
      { name: "Python", role: "API and workers" },
      { name: "FastAPI", role: "REST layer" },
      { name: "React", role: "Dashboard" },
      { name: "PostgreSQL", role: "Metadata and monitored targets" },
      { name: "Celery", role: "Snapshot jobs" },
      { name: "Redis", role: "Broker and cache" },
    ],
    future: [
      "Explain plan diffs between two snapshots in the dashboard",
      "Surface index suggestions next to scanned plan nodes",
    ],
  },
  {
    id: "hookflow",
    number: "02",
    name: "HookFlow",
    tagline: "App-to-app webhook delivery engine",
    category: "systems",
    categoryLabel: "Webhook Delivery Engine",
    accent: "#a78bfa",
    tags: ["TypeScript", "Node.js", "HMAC-SHA256", "Retries"],
    repo: "https://github.com/sabareeshwaran1302/HookFlow",
    summary:
      "Webhook delivery engine with HMAC signing, exponential backoff retries, duplicate prevention and full attempt history.",
    overview:
      "HookFlow is an app-to-app webhook delivery engine. It accepts events, queues them, signs each outbound request and retries failed deliveries with exponential backoff while keeping a complete attempt log.",
    problem:
      "Webhook consumers go down, time out and recover. Without signing, retries and duplicate protection, events arrive late, arrive twice or cannot be trusted by the receiver.",
    solution:
      "HookFlow signs each payload with HMAC-SHA256, attaches an idempotency key and retries transient failures on a backoff schedule. Every attempt is recorded, and in-flight deliveries finish before a graceful shutdown.",
    features: [
      "HMAC-SHA256 request signing for outbound payloads",
      "Reliable delivery through a worker queue",
      "Automatic retries for transient 5xx and timeout failures",
      "Exponential backoff schedule",
      "Idempotency keys to prevent duplicate processing",
      "Delivery history and attempt monitoring",
      "Replay of logged deliveries",
    ],
    architecture: [
      { label: "Event ingest", note: "Accepts an event and returns an idempotency key." },
      { label: "Idempotency key", note: "Stops duplicate events from being processed twice." },
      { label: "Worker queue", note: "Buffers deliveries and decouples workers from the API." },
      { label: "HMAC-SHA256", note: "Signs the outbound payload so receivers can verify it." },
      { label: "Retry backoff", note: "Schedules transient failures with exponential delay." },
      { label: "Attempt log", note: "Stores each delivery result for inspection and replay." },
    ],
    decisions: [
      {
        title: "Sign every outbound request",
        detail:
          "Consumers can verify both origin and integrity with the shared secret and the signature header.",
      },
      {
        title: "Idempotency before processing",
        detail:
          "Duplicate events are caught before a delivery is queued, so receivers do not apply the same event twice.",
      },
      {
        title: "Backoff for failing endpoints",
        detail:
          "Retries wait longer after each failure, giving a struggling consumer time to recover instead of adding load.",
      },
      {
        title: "Graceful shutdown",
        detail:
          "Workers finish in-flight webhook deliveries before the process exits.",
      },
    ],
    stack: [
      { name: "TypeScript", role: "Engine and types" },
      { name: "Node.js", role: "Runtime and workers" },
      { name: "HMAC-SHA256", role: "Request signing" },
      { name: "Retries", role: "Delivery reliability" },
    ],
    future: [
      "Dead-letter queue for deliveries that exhaust all retries",
      "Per-endpoint circuit breaker based on recent failures",
    ],
  },
  {
    id: "later",
    number: "03",
    name: "Later",
    tagline: "Automated deadline and webpage monitoring platform",
    category: "automation",
    categoryLabel: "Deadline Monitoring",
    accent: "#7dd3fc",
    tags: ["TypeScript", "Change Detection", "Scheduling", "Reminders"],
    repo: "https://github.com/sabareeshwaran1302/Later",
    summary:
      "Monitors scholarship, internship and college pages, compares content hashes and tracks deadlines so students get timely reminders.",
    overview:
      "Later is an automated deadline and webpage monitoring platform for students. It watches scholarship portals, internship boards and college notice pages, detects content changes by hash and tracks upcoming deadlines.",
    problem:
      "Scholarship portals and internship boards update quietly. Students miss closing dates because checking every page manually is slow and easy to forget.",
    solution:
      "Later fetches target pages on a schedule, compares content hashes to detect meaningful changes, extracts deadlines from updated pages and sends reminders before closing windows.",
    features: [
      "Website change detection using content hashes",
      "Scholarship and internship page monitoring",
      "Deadline extraction and tracking",
      "Automated reminders ahead of closing dates",
      "Modular page checkers written in TypeScript",
    ],
    architecture: [
      { label: "Target URLs", note: "Scholarship, internship and notice pages on a watchlist." },
      { label: "Scheduled fetch", note: "Checker fetches each watched page on a schedule." },
      { label: "Hash diff", note: "Compares content hashes to spot changes cheaply." },
      { label: "Deadline parser", note: "Extracts dates from updated page content." },
      { label: "Reminder dispatch", note: "Sends alerts before a deadline closes." },
    ],
    decisions: [
      {
        title: "Hash-based comparison",
        detail:
          "Storing a content hash per page avoids noisy comparisons and makes change detection fast.",
      },
      {
        title: "Modular checkers",
        detail:
          "Each kind of page gets its own checker, so new portals can be added without touching the scheduler.",
      },
    ],
    stack: [
      { name: "TypeScript", role: "Checkers and scheduling" },
      { name: "Change detection", role: "Hash comparison" },
      { name: "Reminders", role: "Deadline alerts" },
    ],
    future: [
      "Student-managed watchlists from a simple interface",
      "Richer date parsing for unstructured notice text",
    ],
  },
  {
    id: "rapidaid",
    number: "04",
    name: "RapidAid",
    tagline: "Emergency response triage and routing platform",
    category: "algorithms",
    categoryLabel: "Dispatch Algorithms",
    accent: "#ffb454",
    tags: ["JavaScript", "Priority Queues", "Dijkstra", "HTML", "CSS"],
    repo: "https://github.com/sabareeshwaran1302/RapidAid",
    summary:
      "Emergency triage and dispatch platform built on priority queues, shortest-path routing and hospital capacity matching.",
    overview:
      "RapidAid is an emergency response triage and routing platform built with data structures and graph algorithms. It ranks incoming calls, selects the nearest free ambulance, computes a shortest route and matches a hospital with free capacity.",
    problem:
      "In an emergency, dispatch order and travel time decide outcomes. Manual dispatch can send the wrong unit or route to a full hospital.",
    solution:
      "RapidAid puts incidents in a priority queue by severity, finds the nearest idle ambulance, runs Dijkstra's algorithm on the road network and matches the destination hospital to required capacity.",
    features: [
      "Priority-based emergency triage",
      "Nearest free ambulance dispatch",
      "Shortest-path route calculation on a road graph",
      "Hospital capacity matching",
    ],
    architecture: [
      { label: "Incident triage", note: "Severity score becomes the priority key." },
      { label: "Priority queue", note: "Highest-severity call is served first." },
      { label: "Nearest unit", note: "Selects the closest free ambulance." },
      { label: "Shortest path", note: "Dijkstra over the road network graph." },
      { label: "Hospital match", note: "Picks a hospital with the needed open capacity." },
    ],
    decisions: [
      {
        title: "Priority queue for triage",
        detail:
          "A heap keeps dispatch order deterministic and fast even when many calls arrive together.",
      },
      {
        title: "Dijkstra over the road graph",
        detail:
          "Shortest-path routing gives the ambulance a concrete, explainable route instead of a straight line.",
      },
      {
        title: "Capacity-aware hospital matching",
        detail:
          "Route selection checks open hospital capacity so a unit is not sent to a full facility.",
      },
    ],
    stack: [
      { name: "JavaScript", role: "Algorithms and UI" },
      { name: "Priority queues", role: "Incident triage" },
      { name: "Graph algorithms", role: "Routing and matching" },
      { name: "HTML & CSS", role: "Interface" },
    ],
    future: [
      "Map view with live unit positions",
      "Multi-unit dispatch for large incidents",
    ],
  },
];

export const OPEN_SOURCE: {
  repo: string;
  pr: number;
  title: string;
  description: string;
  badge: string;
  url: string;
}[] = [
  {
    repo: "mchittineni/tf-arch-diagram-generator",
    pr: 68,
    title: "fix(cli): answer 400 for request paths URL cannot parse",
    description:
      "Malformed // request paths now return HTTP 400 with security headers intact instead of crashing the server.",
    badge: "Merged · v1.4.5",
    url: "https://github.com/mchittineni/tf-arch-diagram-generator/pull/68",
  },
  {
    repo: "mchittineni/fde-from-scratch",
    pr: 41,
    title: "fix: describe tied pillar scores as balanced",
    description:
      "Equal diagnostic pillar scores now report as balanced instead of inventing an artificial strength or gap.",
    badge: "Merged",
    url: "https://github.com/mchittineni/fde-from-scratch/pull/41",
  },
  {
    repo: "mchittineni/fde-from-scratch",
    pr: 42,
    title: "fix: keep scroll-reveal sections visible when printing",
    description:
      "Scroll-animated sections now stay visible and readable in print mode and PDF exports.",
    badge: "Merged",
    url: "https://github.com/mchittineni/fde-from-scratch/pull/42",
  },
  {
    repo: "s1mpLyy/halftone",
    pr: 47,
    title: "Open PSB files, and refuse the ones a browser canvas can't hold",
    description:
      "Added large Photoshop PSB support with graceful canvas dimension checks and clear user feedback.",
    badge: "Merged · Closes #18",
    url: "https://github.com/s1mpLyy/halftone/pull/47",
  },
  {
    repo: "s1mpLyy/halftone",
    pr: 48,
    title: "Keep Color Balance and Black & White adjustment layers in PSD files",
    description:
      "Preserved Color Balance and Black & White adjustment layer data across PSD save and reload cycles.",
    badge: "Merged · Closes #17",
    url: "https://github.com/s1mpLyy/halftone/pull/48",
  },
];

export const SKILL_GROUPS: {
  id: string;
  label: string;
  note: string;
  items: string[];
}[] = [
  {
    id: "languages",
    label: "Programming",
    note: "Used in coursework, projects and problem-solving practice.",
    items: ["C++", "Java", "Python", "JavaScript", "TypeScript"],
  },
  {
    id: "frontend",
    label: "Frontend",
    note: "Interfaces for tools and dashboards.",
    items: ["HTML", "CSS", "React"],
  },
  {
    id: "backend",
    label: "Backend",
    note: "APIs, workers and delivery engines.",
    items: ["Node.js", "FastAPI"],
  },
  {
    id: "databases",
    label: "Databases",
    note: "Storage, caching and query analysis.",
    items: ["PostgreSQL", "Redis"],
  },
  {
    id: "tools",
    label: "Tools & Technology",
    note: "Daily development and collaboration workflow.",
    items: ["Git", "GitHub", "Docker"],
  },
  {
    id: "foundations",
    label: "Foundations",
    note: "Core computer science subjects I keep practising.",
    items: [
      "Data Structures & Algorithms",
      "Database Management Systems",
      "Object-Oriented Programming",
      "Software Engineering",
    ],
  },
];

export const ACADEMIC_TIMELINE = [
  {
    period: "2025",
    title: "Joined Madras Institute of Technology",
    detail:
      "Started B.E. Computer Science and Engineering at MIT, Anna University, Chennai.",
    tag: "Education",
  },
  {
    period: "2025",
    title: "Semester 1 — 8.8 GPA",
    detail: "First semester grade point average of 8.8.",
    tag: "Academics",
  },
  {
    period: "2026",
    title: "Semester 2 — 9.0 GPA",
    detail: "Second semester grade point average of 9.0. Overall CGPA: 8.9 / 10.",
    tag: "Academics",
  },
  {
    period: "Ongoing",
    title: "NSS student volunteer",
    detail: "Volunteering with the National Service Scheme at MIT Chrompet.",
    tag: "Community",
  },
  {
    period: "Ongoing",
    title: "Practice repositories",
    detail:
      "Maintaining DSA notes, C++ LeetCode solutions and Java practice drills on GitHub.",
    tag: "Practice",
  },
];

export const PRACTICE_REPOS = [
  {
    name: "DSA",
    note: "Patterns & notes",
    url: "https://github.com/sabareeshwaran1302/DSA",
  },
  {
    name: "Leetcode",
    note: "C++ solutions",
    url: "https://github.com/sabareeshwaran1302/Leetcode",
  },
  {
    name: "Java",
    note: "Practice drills",
    url: "https://github.com/sabareeshwaran1302/Java",
  },
];

export const HOTSPOTS = [
  {
    id: "core",
    label: "Core",
    title: "Database observability",
    text: "QueryLens reads PostgreSQL statistics and inspects execution plans inside read-only transactions.",
  },
  {
    id: "ring",
    label: "Relay ring",
    title: "Reliable delivery",
    text: "HookFlow signs every webhook payload with HMAC-SHA256 and retries failed deliveries with backoff.",
  },
  {
    id: "cluster",
    label: "Node cluster",
    title: "Tools and dispatch",
    text: "Later watches application pages for deadline changes. RapidAid routes emergency dispatches over a road graph.",
  },
];
