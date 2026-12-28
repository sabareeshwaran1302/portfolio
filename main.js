(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Footer year & IST clock
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  var clockEl = document.getElementById("clock");
  function tickClock() {
    if (!clockEl) return;
    var now = new Date();
    var ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60000);
    var pad = function (n) { return n < 10 ? "0" + n : "" + n; };
    clockEl.textContent = pad(ist.getHours()) + ":" + pad(ist.getMinutes()) + ":" + pad(ist.getSeconds()) + " IST";
  }
  tickClock();
  setInterval(tickClock, 1000);

  // Scroll progress bar
  var progressEl = document.getElementById("scrollProgress");
  window.addEventListener("scroll", function () {
    if (!progressEl) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progressEl.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0).toFixed(1) + "%";
  }, { passive: true });

  // Toast helper
  var toastEl = document.getElementById("toast");
  var toastTimer;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
  }

  // Copy email buttons
  function copyEmail(mail) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(mail).then(
        function () { showToast("Copied: " + mail); },
        function () { showToast("Email: " + mail); }
      );
    } else {
      showToast("Email: " + mail);
    }
  }
  ["copyEmail", "heroCopyEmail"].forEach(function (id) {
    var btn = document.getElementById(id);
    if (btn) btn.addEventListener("click", function () {
      copyEmail(btn.getAttribute("data-mail") || "sabareeshwaran2568@gmail.com");
    });
  });

  // Theme switcher
  var accentMap = {
    cyan: { a1: "56, 189, 248", a2: "129, 140, 248" },
    emerald: { a1: "52, 211, 153", a2: "45, 212, 191" },
    violet: { a1: "167, 139, 250", a2: "244, 114, 182" }
  };
  var currentTheme = "cyan";
  function setTheme(name) {
    currentTheme = accentMap[name] ? name : "cyan";
    document.documentElement.setAttribute("data-theme", currentTheme);
    document.querySelectorAll(".theme-dot").forEach(function (d) {
      d.classList.toggle("active", d.getAttribute("data-set-theme") === currentTheme);
    });
  }
  document.querySelectorAll(".theme-dot").forEach(function (dot) {
    dot.addEventListener("click", function () {
      setTheme(dot.getAttribute("data-set-theme"));
    });
  });

  // 3D Holographic Card Tilt
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".holo-card").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--ry", ((px - 0.5) * 6).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((0.5 - py) * 5).toFixed(2) + "deg");
        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      });
      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--ry", "0deg");
        card.style.setProperty("--rx", "0deg");
      });
    });
  }

  // Project Filter Tabs
  document.querySelectorAll(".filter-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var f = btn.getAttribute("data-filter");
      document.querySelectorAll(".filter-btn").forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      document.querySelectorAll(".p-card").forEach(function (card) {
        var match = f === "all" || card.getAttribute("data-cat") === f;
        card.classList.toggle("hidden", !match);
      });
    });
  });

  // Architecture Drawer Data
  var ARCH = {
    querylens: {
      cat: "Database Observability",
      title: "QueryLens",
      desc: "Separates Application Metadata PostgreSQL from external Monitored Targets, safely collects telemetry, and protects every credential.",
      flow: ["React UI", "FastAPI REST", "SQLGlot AST Guard", "Read-Only TX", "EXPLAIN JSON", "Celery + Redis"],
      points: [
        "Parses SQL with SQLGlot AST to block mutations and stacked queries before EXPLAIN.",
        "Encrypts monitored DB passwords at rest with MultiFernet rotation + SSRF CIDR validation.",
        "Runs periodic Celery snapshots and raises deduplicated latency regression alerts."
      ],
      repo: "https://github.com/sabareeshwaran1302/QueryLens"
    },
    hookflow: {
      cat: "Webhook Delivery Engine",
      title: "HookFlow",
      desc: "Ensures reliable event delivery between applications with cryptographic request signing, retries, and full attempt visibility.",
      flow: ["Event Ingest", "Idempotency Key", "Worker Queue", "HMAC-SHA256", "Retry Backoff", "Attempt Log"],
      points: [
        "Signs outbound webhook payloads so downstream consumers can verify authenticity.",
        "Retries transient 5xx/timeout errors with clear delivery attempt history.",
        "Supports replay and graceful shutdown waiting for in-flight webhook deliveries."
      ],
      repo: "https://github.com/sabareeshwaran1302/HookFlow"
    },
    later: {
      cat: "Deadline Monitoring",
      title: "Later",
      desc: "Automates monitoring across scholarship, internship, and college announcement pages so students never miss important dates.",
      flow: ["Target URLs", "Scheduled Fetch", "Diff Check", "Deadline Parser", "Reminder Dispatch"],
      points: [
        "Monitors heterogeneous college, internship, and scholarship notice feeds automatically.",
        "Extracts upcoming deadlines and notifies students ahead of closing windows.",
        "Built in TypeScript with clean modular checkers."
      ],
      repo: "https://github.com/sabareeshwaran1302/Later"
    },
    rapidaid: {
      cat: "DSA & Dispatch Routing",
      title: "RapidAid",
      desc: "Ranks emergency requests by severity, dispatches the nearest free ambulance, finds optimal road routes, and matches hospital capacity.",
      flow: ["Incident Triage", "Priority Queue", "Nearest Unit", "Shortest Path", "Hospital Match"],
      points: [
        "Ranks incoming emergency calls deterministically using priority scheduling.",
        "Computes shortest-path ambulance routing across road network graphs.",
        "Selects destination hospitals matching required trauma care and open capacity."
      ],
      repo: "https://github.com/sabareeshwaran1302/RapidAid"
    }
  };

  var drawerBackdrop = document.getElementById("drawerBackdrop");
  function openDrawer(key) {
    var d = ARCH[key];
    if (!d || !drawerBackdrop) return;
    document.getElementById("drawerCategory").textContent = d.cat;
    document.getElementById("drawerTitle").textContent = d.title;
    document.getElementById("drawerDesc").textContent = d.desc;
    document.getElementById("drawerRepo").href = d.repo;
    document.getElementById("drawerFlow").innerHTML = d.flow.map(function (n, idx) {
      return '<span class="flow-node">' + n + '</span>' + (idx < d.flow.length - 1 ? '<span class="muted">&#8594;</span>' : '');
    }).join("");
    document.getElementById("drawerPoints").innerHTML = d.points.map(function (p) {
      return '<li>' + p + '</li>';
    }).join("");
    drawerBackdrop.hidden = false;
  }
  function closeDrawer() {
    if (drawerBackdrop) drawerBackdrop.hidden = true;
  }
  document.querySelectorAll("[data-open-project]").forEach(function (b) {
    b.addEventListener("click", function () { openDrawer(b.getAttribute("data-open-project")); });
  });
  var closeBtn = document.getElementById("drawerClose");
  if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
  if (drawerBackdrop) drawerBackdrop.addEventListener("click", function (e) {
    if (e.target === drawerBackdrop) closeDrawer();
  });

  // Systems Reliability Lab Simulator
  var SIMS = {
    querylens: {
      title: "querylens-pipeline.log",
      steps: ["1. Parse AST", "2. SSRF Check", "3. Read-Only TX", "4. EXPLAIN JSON"],
      lines: [
        "[AST] Checking SQL: SELECT * FROM orders WHERE user_id = 42;",
        "[AST] Verified single read-only SELECT statement (no mutations).",
        "[SSRF] Host 10.0.4.12 verified against allowed workspace policy.",
        "[PG] BEGIN TRANSACTION READ ONLY; SET LOCAL statement_timeout = '3000ms';",
        "[PLAN] Seq Scan on orders (cost=0.00..1842.00 rows=94200)",
        "[SUGGEST] CREATE INDEX CONCURRENTLY idx_orders_user_id ON orders(user_id);",
        "[DONE] Rolled back cleanly. Snapshot saved."
      ]
    },
    hookflow: {
      title: "hookflow-worker.log",
      steps: ["1. Sign HMAC", "2. Attempt #1", "3. Backoff", "4. Delivered 200"],
      lines: [
        "[INGEST] Event evt_98a1 queued for endpoint https://api.acme.dev/hooks",
        "[SIGN] Generated X-HookFlow-Signature: sha256=7f3a91c...",
        "[POST #1] -> 503 Service Unavailable (timeout 420ms)",
        "[RETRY] Scheduled attempt #2 with exponential backoff (+2000ms)",
        "[POST #2] -> 200 OK (latency 118ms)",
        "[AUDIT] Delivery log persisted. Idempotency key locked."
      ]
    },
    later: {
      title: "later-watcher.log",
      steps: ["1. Fetch Portal", "2. Compute Hash", "3. Extract Date", "4. Notify"],
      lines: [
        "[POLL] Scanning scholarship & MIT notice boards...",
        "[DIFF] Change detected on portal: 'Summer Research Fellowship 2027'",
        "[PARSE] Deadline extracted: 15 Jan 2027 (17 days remaining)",
        "[NOTIFY] Queued reminder alert for student watchlist."
      ]
    },
    rapidaid: {
      title: "rapidaid-dispatch.log",
      steps: ["1. Priority Heap", "2. Nearest Unit", "3. Dijkstra Route", "4. Hospital Bed"],
      lines: [
        "[TRIAGE] Priority-1 Cardiac call pushed to max-heap (score=98)",
        "[UNIT] Nearest idle ambulance AMB-04 located (1.4 km away)",
        "[ROUTE] Shortest path computed via Chrompet arterial graph (ETA 4m 10s)",
        "[HOSPITAL] Matched ICU bed capacity -> Dispatched AMB-04."
      ]
    }
  };

  var activeSim = "querylens";
  var simTimer = null;
  function loadSim(name, autoRun) {
    activeSim = name;
    var s = SIMS[name];
    document.querySelectorAll(".lab-btn").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-sim") === name);
    });
    document.getElementById("simTitle").textContent = s.title;
    document.getElementById("simSteps").innerHTML = s.steps.map(function (st) {
      return '<span class="step-pill">' + st + '</span>';
    }).join("");
    document.getElementById("simOutput").textContent = "Ready. Click 'Run Simulation' to trace " + name + "...";
    if (autoRun) runSim();
  }

  function runSim() {
    clearInterval(simTimer);
    var s = SIMS[activeSim];
    var out = document.getElementById("simOutput");
    var pills = document.querySelectorAll("#simSteps .step-pill");
    pills.forEach(function (p) { p.classList.remove("done"); });
    out.textContent = "";
    var i = 0;
    simTimer = setInterval(function () {
      if (i < s.lines.length) {
        out.textContent += (i === 0 ? "" : "\n") + s.lines[i];
        var stepIdx = Math.min(pills.length - 1, Math.floor((i / s.lines.length) * pills.length));
        if (pills[stepIdx]) pills[stepIdx].classList.add("done");
        i++;
      } else {
        pills.forEach(function (p) { p.classList.add("done"); });
        clearInterval(simTimer);
      }
    }, 260);
  }

  document.querySelectorAll(".lab-btn").forEach(function (btn) {
    btn.addEventListener("click", function () { loadSim(btn.getAttribute("data-sim"), true); });
  });
  var simRunBtn = document.getElementById("simRun");
  if (simRunBtn) simRunBtn.addEventListener("click", runSim);
  loadSim("querylens", true);

  // Command Palette (Ctrl+K)
  var cmdBackdrop = document.getElementById("cmdBackdrop");
  var cmdInput = document.getElementById("cmdInput");
  var cmdList = document.getElementById("cmdList");
  var COMMANDS = [
    { label: "Jump to Featured Projects", hint: "#projects", run: function () { location.hash = "#projects"; } },
    { label: "Jump to Systems Reliability Lab", hint: "#lab", run: function () { location.hash = "#lab"; } },
    { label: "Inspect QueryLens Architecture", hint: "Drawer", run: function () { openDrawer("querylens"); } },
    { label: "Inspect HookFlow Architecture", hint: "Drawer", run: function () { openDrawer("hookflow"); } },
    { label: "Inspect Later Architecture", hint: "Drawer", run: function () { openDrawer("later"); } },
    { label: "Inspect RapidAid Architecture", hint: "Drawer", run: function () { openDrawer("rapidaid"); } },
    { label: "Switch Theme: Cyber Cyan", hint: "Theme", run: function () { setTheme("cyan"); } },
    { label: "Switch Theme: Emerald Matrix", hint: "Theme", run: function () { setTheme("emerald"); } },
    { label: "Switch Theme: Solar Violet", hint: "Theme", run: function () { setTheme("violet"); } },
    { label: "Copy Email Address", hint: "Clipboard", run: function () { copyEmail("sabareeshwaran2568@gmail.com"); } }
  ];

  function renderCmds(q) {
    var term = (q || "").toLowerCase();
    var filtered = COMMANDS.filter(function (c) { return c.label.toLowerCase().indexOf(term) !== -1; });
    cmdList.innerHTML = filtered.map(function (c, idx) {
      return '<button class="cmd-item" data-cmd="' + idx + '" type="button"><span>' + c.label + '</span><span>' + c.hint + '</span></button>';
    }).join("");
    cmdList.querySelectorAll(".cmd-item").forEach(function (el) {
      el.addEventListener("click", function () {
        filtered[Number(el.getAttribute("data-cmd"))].run();
        closeCmd();
      });
    });
  }
  function openCmd() {
    if (!cmdBackdrop) return;
    cmdBackdrop.hidden = false;
    cmdInput.value = "";
    renderCmds("");
    cmdInput.focus();
  }
  function closeCmd() {
    if (cmdBackdrop) cmdBackdrop.hidden = true;
  }
  var cmdOpenBtn = document.getElementById("cmdOpen");
  if (cmdOpenBtn) cmdOpenBtn.addEventListener("click", openCmd);
  if (cmdInput) cmdInput.addEventListener("input", function () { renderCmds(cmdInput.value); });
  if (cmdBackdrop) cmdBackdrop.addEventListener("click", function (e) {
    if (e.target === cmdBackdrop) closeCmd();
  });
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdBackdrop.hidden) openCmd(); else closeCmd();
    } else if (e.key === "Escape") {
      closeCmd();
      closeDrawer();
    }
  });

  // Panoramic 3D Isometric Cluster & Live Data Packets Canvas
  var canvas = document.getElementById("isoCanvas");
  var stage = document.getElementById("isoStage");
  if (!canvas || !canvas.getContext || !stage) return;

  var ctx = canvas.getContext("2d");
  var W = 0, H = 0, DPR = 1;
  var camYaw = 0.65, camPitch = 0.52;
  var targetYaw = 0.65, targetPitch = 0.52;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth;
    H = stage.clientHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  // 3D Pillars representing core projects & infra
  var pillars = [
    { x: -1.7, z: -0.7, h: 0.95, label: "QueryLens", color: "a1" },
    { x: -0.6, z: 0.8,  h: 0.72, label: "PostgreSQL", color: "a1" },
    { x: 0.0,  z: -0.3, h: 1.15, label: "HookFlow", color: "a2" },
    { x: 0.9,  z: 0.7,  h: 0.68, label: "Redis Queue", color: "ok" },
    { x: 1.7,  z: -0.5, h: 0.85, label: "Later", color: "ok" },
    { x: 0.3,  z: -1.2, h: 0.62, label: "RapidAid", color: "warn" }
  ];

  var links = [[0, 1], [0, 2], [2, 3], [3, 4], [2, 5], [1, 3], [4, 5]];
  var packets = [];
  var ripples = [];

  function spawnPacket(fromIdx, toIdx) {
    packets.push({ from: fromIdx, to: toIdx, t: 0, speed: 0.012 + Math.random() * 0.01 });
  }
  for (var p = 0; p < 10; p++) {
    var l = links[p % links.length];
    spawnPacket(l[0], l[1]);
  }

  function emitBurst() {
    links.forEach(function (lk) {
      spawnPacket(lk[0], lk[1]);
      spawnPacket(lk[1], lk[0]);
    });
    if (packets.length > 45) packets.splice(0, packets.length - 45);
    ripples.push({ r: 10, a: 0.8 });
  }
  var burstBtn = document.getElementById("burstBtn");
  if (burstBtn) burstBtn.addEventListener("click", emitBurst);
  stage.addEventListener("click", function (e) {
    if (e.target !== burstBtn) emitBurst();
  });

  if (finePointer) {
    stage.addEventListener("pointermove", function (e) {
      var rect = stage.getBoundingClientRect();
      var nx = (e.clientX - rect.left) / rect.width - 0.5;
      var ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetYaw = 0.65 + nx * 0.48;
      targetPitch = 0.52 + ny * 0.25;
    });
    stage.addEventListener("pointerleave", function () {
      targetYaw = 0.65;
      targetPitch = 0.52;
    });
  }

  function proj3D(x, y, z, yaw, pitch, scale) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    var x1 = x * cy - z * sy;
    var z1 = x * sy + z * cy;
    var y2 = y * cp - z1 * sp;
    var z2 = y * sp + z1 * cp;
    var fov = 5.4;
    var s = fov / (fov + z2);
    return { x: W / 2 + x1 * scale * s, y: H / 2 + 24 - y2 * scale * s, z: z2, s: s };
  }

  function getColor(key, alpha) {
    var th = accentMap[currentTheme] || accentMap.cyan;
    if (key === "a1") return "rgba(" + th.a1 + ", " + alpha + ")";
    if (key === "a2") return "rgba(" + th.a2 + ", " + alpha + ")";
    if (key === "ok") return "rgba(52, 211, 153, " + alpha + ")";
    return "rgba(245, 158, 11, " + alpha + ")";
  }

  function drawPillar(pl, yaw, pitch, scale, tSec) {
    var w = 0.24;
    var floatY = Math.sin(tSec * 1.4 + pl.x) * 0.04;
    var baseY = -0.35;
    var topY = baseY + pl.h + floatY;
    var corners = [[-w, -w], [w, -w], [w, w], [-w, w]];
    var bot = corners.map(function (c) { return proj3D(pl.x + c[0], baseY, pl.z + c[1], yaw, pitch, scale); });
    var top = corners.map(function (c) { return proj3D(pl.x + c[0], topY, pl.z + c[1], yaw, pitch, scale); });

    // Vertical edges & translucent faces
    ctx.strokeStyle = getColor(pl.color, 0.55);
    ctx.fillStyle = getColor(pl.color, 0.10);
    ctx.lineWidth = 1.2;

    for (var i = 0; i < 4; i++) {
      var n = (i + 1) % 4;
      ctx.beginPath();
      ctx.moveTo(bot[i].x, bot[i].y);
      ctx.lineTo(bot[n].x, bot[n].y);
      ctx.lineTo(top[n].x, top[n].y);
      ctx.lineTo(top[i].x, top[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Top cap glow
    ctx.fillStyle = getColor(pl.color, 0.26);
    ctx.beginPath();
    top.forEach(function (pt, idx) {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Floating label above pillar
    var lbl = proj3D(pl.x, topY + 0.22, pl.z, yaw, pitch, scale);
    ctx.font = "600 11px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(241, 245, 249, 0.9)";
    ctx.fillText(pl.label, lbl.x, lbl.y);
  }

  var tStart = performance.now();
  function frame(now) {
    var tSec = (now - tStart) * 0.001;
    ctx.clearRect(0, 0, W, H);

    camYaw += (targetYaw + (reduceMotion ? 0 : Math.sin(tSec * 0.35) * 0.12) - camYaw) * 0.06;
    camPitch += (targetPitch - camPitch) * 0.06;

    var scale = Math.min(W * 0.21, 130);

    // 3D Floor Grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.10)";
    ctx.lineWidth = 1;
    for (var gx = -2.5; gx <= 2.5; gx += 0.5) {
      var a = proj3D(gx, -0.35, -1.8, camYaw, camPitch, scale);
      var b = proj3D(gx, -0.35, 1.8, camYaw, camPitch, scale);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    for (var gz = -1.5; gz <= 1.5; gz += 0.5) {
      var c = proj3D(-2.5, -0.35, gz, camYaw, camPitch, scale);
      var d = proj3D(2.5, -0.35, gz, camYaw, camPitch, scale);
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
    }

    // Links between pillars
    links.forEach(function (lk) {
      var p1 = pillars[lk[0]], p2 = pillars[lk[1]];
      var a = proj3D(p1.x, -0.35 + p1.h * 0.6, p1.z, camYaw, camPitch, scale);
      var b = proj3D(p2.x, -0.35 + p2.h * 0.6, p2.z, camYaw, camPitch, scale);
      ctx.strokeStyle = getColor(p1.color, 0.25);
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    });

    // Depth-sorted 3D Pillars
    var sorted = pillars.slice().sort(function (u, v) {
      var pu = proj3D(u.x, 0, u.z, camYaw, camPitch, scale);
      var pv = proj3D(v.x, 0, v.z, camYaw, camPitch, scale);
      return pv.z - pu.z;
    });
    sorted.forEach(function (pl) { drawPillar(pl, camYaw, camPitch, scale, tSec); });

    // Live animated data packets jumping along 3D edges
    for (var k = packets.length - 1; k >= 0; k--) {
      var pk = packets[k];
      if (!reduceMotion) pk.t += pk.speed;
      if (pk.t >= 1) {
        var nextLk = links[Math.floor(Math.random() * links.length)];
        pk.from = nextLk[0];
        pk.to = nextLk[1];
        pk.t = 0;
      }
      var pA = pillars[pk.from], pB = pillars[pk.to];
      var px = pA.x + (pB.x - pA.x) * pk.t;
      var pz = pA.z + (pB.z - pA.z) * pk.t;
      var py = -0.35 + (pA.h + (pB.h - pA.h) * pk.t) * 0.65 + Math.sin(pk.t * Math.PI) * 0.35;
      var pt = proj3D(px, py, pz, camYaw, camPitch, scale);
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = getColor(pA.color, 0.9);
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.2 * pt.s, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Burst shockwaves
    for (var rIdx = ripples.length - 1; rIdx >= 0; rIdx--) {
      var rp = ripples[rIdx];
      rp.r += 5;
      rp.a *= 0.93;
      ctx.strokeStyle = getColor("a1", rp.a.toFixed(3));
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(W / 2, H / 2 + 24, rp.r * 1.4, rp.r * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (rp.a < 0.03) ripples.splice(rIdx, 1);
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
