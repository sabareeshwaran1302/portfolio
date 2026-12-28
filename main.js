(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // ---------- Footer year & IST clock ----------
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

  // ---------- Scroll progress ----------
  var progressEl = document.getElementById("scrollProgress");
  window.addEventListener("scroll", function () {
    if (!progressEl) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progressEl.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0).toFixed(1) + "%";
  }, { passive: true });

  // ---------- Toast ----------
  var toastEl = document.getElementById("toast");
  var toastTimer;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
  }

  // ---------- Copy email ----------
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

  // ---------- Theme toggle (dark / light) ----------
  var themeToggle = document.getElementById("themeToggle");
  function currentTheme() { return document.documentElement.getAttribute("data-theme") || "dark"; }
  function setThemeMode(mode) {
    var m = mode === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", m);
    try { localStorage.setItem("theme", m); } catch (e) {}
    updateMetaTheme();
  }
  function updateMetaTheme() {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", currentTheme() === "light" ? "#faf7f2" : "#0b0d12");
  }
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      setThemeMode(currentTheme() === "dark" ? "light" : "dark");
    });
  }
  // Restore saved theme
  try {
    var saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") setThemeMode(saved);
  } catch (e) {}

  // ---------- Reveal on scroll ----------
  if (!reduceMotion && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".section, .project-row, .oss-item, .bento-card").forEach(function (el) {
      el.classList.add("reveal");
      io.observe(el);
    });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  // ---------- Project filter ----------
  document.querySelectorAll(".filter-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var f = btn.getAttribute("data-filter");
      document.querySelectorAll(".filter-btn").forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      document.querySelectorAll(".project-row").forEach(function (card) {
        var match = f === "all" || card.getAttribute("data-cat") === f;
        card.classList.toggle("hidden", !match);
      });
    });
  });

  // ---------- Architecture drawer ----------
  var ARCH = {
    querylens: { cat: "Database Observability", title: "QueryLens", desc: "Separates Application Metadata PostgreSQL from external Monitored Targets, safely collects telemetry, and protects every credential.", flow: ["React UI", "FastAPI REST", "SQLGlot AST Guard", "Read-Only TX", "EXPLAIN JSON", "Celery + Redis"], points: ["Parses SQL with SQLGlot AST to block mutations and stacked queries before EXPLAIN.", "Encrypts monitored DB passwords at rest with MultiFernet rotation + SSRF CIDR validation.", "Runs periodic Celery snapshots and raises deduplicated latency regression alerts."], repo: "https://github.com/sabareeshwaran1302/QueryLens" },
    hookflow: { cat: "Webhook Delivery Engine", title: "HookFlow", desc: "Ensures reliable event delivery between applications with cryptographic request signing, retries, and full attempt visibility.", flow: ["Event Ingest", "Idempotency Key", "Worker Queue", "HMAC-SHA256", "Retry Backoff", "Attempt Log"], points: ["Signs outbound webhook payloads so downstream consumers can verify authenticity.", "Retries transient 5xx/timeout errors with clear delivery attempt history.", "Supports replay and graceful shutdown waiting for in-flight webhook deliveries."], repo: "https://github.com/sabareeshwaran1302/HookFlow" },
    later: { cat: "Deadline Monitoring", title: "Later", desc: "Automates monitoring across scholarship, internship, and college announcement pages so students never miss important dates.", flow: ["Target URLs", "Scheduled Fetch", "Diff Check", "Deadline Parser", "Reminder Dispatch"], points: ["Monitors heterogeneous college, internship, and scholarship notice feeds automatically.", "Extracts upcoming deadlines and notifies students ahead of closing windows.", "Built in TypeScript with clean modular checkers."], repo: "https://github.com/sabareeshwaran1302/Later" },
    rapidaid: { cat: "DSA & Dispatch Routing", title: "RapidAid", desc: "Ranks emergency requests by severity, dispatches the nearest free ambulance, finds optimal road routes, and matches hospital capacity.", flow: ["Incident Triage", "Priority Queue", "Nearest Unit", "Shortest Path", "Hospital Match"], points: ["Ranks incoming emergency calls deterministically using priority scheduling.", "Computes shortest-path ambulance routing across road network graphs.", "Selects destination hospitals matching required trauma care and open capacity."], repo: "https://github.com/sabareeshwaran1302/RapidAid" }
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
    document.getElementById("drawerPoints").innerHTML = d.points.map(function (p) { return '<li>' + p + '</li>'; }).join("");
    drawerBackdrop.hidden = false;
  }
  function closeDrawer() { if (drawerBackdrop) drawerBackdrop.hidden = true; }
  document.querySelectorAll("[data-open-project]").forEach(function (b) {
    b.addEventListener("click", function () { openDrawer(b.getAttribute("data-open-project")); });
  });
  var closeBtn = document.getElementById("drawerClose");
  if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
  if (drawerBackdrop) drawerBackdrop.addEventListener("click", function (e) { if (e.target === drawerBackdrop) closeDrawer(); });

  // ---------- Systems Reliability Lab ----------
  var SIMS = {
    querylens: { title: "querylens-pipeline.log", steps: ["1. Parse AST", "2. SSRF Check", "3. Read-Only TX", "4. EXPLAIN JSON"], lines: ["[AST] Checking SQL: SELECT * FROM orders WHERE user_id = 42;", "[AST] Verified single read-only SELECT statement (no mutations).", "[SSRF] Host 10.0.4.12 verified against allowed workspace policy.", "[PG] BEGIN TRANSACTION READ ONLY; SET LOCAL statement_timeout = '3000ms';", "[PLAN] Seq Scan on orders (cost=0.00..1842.00 rows=94200)", "[SUGGEST] CREATE INDEX CONCURRENTLY idx_orders_user_id ON orders(user_id);", "[DONE] Rolled back cleanly. Snapshot saved."] },
    hookflow: { title: "hookflow-worker.log", steps: ["1. Sign HMAC", "2. Attempt #1", "3. Backoff", "4. Delivered 200"], lines: ["[INGEST] Event evt_98a1 queued for endpoint https://api.acme.dev/hooks", "[SIGN] Generated X-HookFlow-Signature: sha256=7f3a91c...", "[POST #1] -> 503 Service Unavailable (timeout 420ms)", "[RETRY] Scheduled attempt #2 with exponential backoff (+2000ms)", "[POST #2] -> 200 OK (latency 118ms)", "[AUDIT] Delivery log persisted. Idempotency key locked."] },
    later: { title: "later-watcher.log", steps: ["1. Fetch Portal", "2. Compute Hash", "3. Extract Date", "4. Notify"], lines: ["[POLL] Scanning scholarship & MIT notice boards...", "[DIFF] Change detected on portal: 'Summer Research Fellowship 2027'", "[PARSE] Deadline extracted: 15 Jan 2027 (17 days remaining)", "[NOTIFY] Queued reminder alert for student watchlist."] },
    rapidaid: { title: "rapidaid-dispatch.log", steps: ["1. Priority Heap", "2. Nearest Unit", "3. Dijkstra Route", "4. Hospital Bed"], lines: ["[TRIAGE] Priority-1 Cardiac call pushed to max-heap (score=98)", "[UNIT] Nearest idle ambulance AMB-04 located (1.4 km away)", "[ROUTE] Shortest path computed via Chrompet arterial graph (ETA 4m 10s)", "[HOSPITAL] Matched ICU bed capacity -> Dispatched AMB-04."] }
  };

  var activeSim = "querylens";
  var simTimer = null;
  function loadSim(name, autoRun) {
    activeSim = name;
    var s = SIMS[name];
    document.querySelectorAll(".lab-btn").forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-sim") === name); });
    document.getElementById("simTitle").textContent = s.title;
    document.getElementById("simSteps").innerHTML = s.steps.map(function (st) { return '<span class="step-pill">' + st + '</span>'; }).join("");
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

  // ---------- Command Palette ----------
  var cmdBackdrop = document.getElementById("cmdBackdrop");
  var cmdInput = document.getElementById("cmdInput");
  var cmdList = document.getElementById("cmdList");
  var COMMANDS = [
    { label: "Jump to About", hint: "#about", run: function () { location.hash = "#about"; } },
    { label: "Jump to Work", hint: "#projects", run: function () { location.hash = "#projects"; } },
    { label: "Jump to Systems Lab", hint: "#lab", run: function () { location.hash = "#lab"; } },
    { label: "Jump to Open Source", hint: "#opensource", run: function () { location.hash = "#opensource"; } },
    { label: "Inspect QueryLens Architecture", hint: "Drawer", run: function () { openDrawer("querylens"); } },
    { label: "Inspect HookFlow Architecture", hint: "Drawer", run: function () { openDrawer("hookflow"); } },
    { label: "Inspect Later Architecture", hint: "Drawer", run: function () { openDrawer("later"); } },
    { label: "Inspect RapidAid Architecture", hint: "Drawer", run: function () { openDrawer("rapidaid"); } },
    { label: "Switch to Dark Theme", hint: "Theme", run: function () { setThemeMode("dark"); } },
    { label: "Switch to Light Theme", hint: "Theme", run: function () { setThemeMode("light"); } },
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
  function closeCmd() { if (cmdBackdrop) cmdBackdrop.hidden = true; }
  var cmdOpenBtn = document.getElementById("cmdOpen");
  if (cmdOpenBtn) cmdOpenBtn.addEventListener("click", openCmd);
  if (cmdInput) cmdInput.addEventListener("input", function () { renderCmds(cmdInput.value); });
  if (cmdBackdrop) cmdBackdrop.addEventListener("click", function (e) { if (e.target === cmdBackdrop) closeCmd(); });
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdBackdrop.hidden) openCmd(); else closeCmd();
    } else if (e.key === "Escape") {
      closeCmd();
      closeDrawer();
    }
  });

  // ---------- Hero 3D: morphing sphere + rings + particles ----------
  var canvas = document.getElementById("heroCanvas");
  var hero = document.getElementById("hero");
  if (!canvas || !canvas.getContext || !hero) return;

  var ctx = canvas.getContext("2d");
  var W = 0, H = 0, DPR = 1;
  var camYaw = 0.0, camPitch = 0.15;
  var targetYaw = 0.0, targetPitch = 0.15;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = hero.clientWidth;
    H = hero.clientHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  // Accent color from theme
  function accentRGB() {
    return currentTheme() === "light" ? "180, 83, 9" : "245, 158, 11";
  }
  function accent2RGB() {
    return currentTheme() === "light" ? "13, 148, 136" : "45, 212, 191";
  }

  // Sphere grid
  var LAT = 26, LON = 34;
  var particles = [];
  for (var i = 0; i < 90; i++) {
    particles.push({
      theta: Math.random() * Math.PI * 2,
      phi: Math.acos(2 * Math.random() - 1),
      r: 1.5 + Math.random() * 1.2,
      speed: 0.1 + Math.random() * 0.25,
      size: 0.6 + Math.random() * 1.4
    });
  }
  var burstParticles = [];
  var ripples = [];

  function emitBurst() {
    for (var i = 0; i < 40; i++) {
      var ang = Math.random() * Math.PI * 2;
      var elev = (Math.random() - 0.5) * Math.PI;
      burstParticles.push({
        x: Math.cos(elev) * Math.cos(ang),
        y: Math.sin(elev),
        z: Math.cos(elev) * Math.sin(ang),
        vx: Math.cos(elev) * Math.cos(ang) * (0.02 + Math.random() * 0.04),
        vy: Math.sin(elev) * (0.02 + Math.random() * 0.04),
        vz: Math.cos(elev) * Math.sin(ang) * (0.02 + Math.random() * 0.04),
        life: 1.0
      });
    }
    ripples.push({ r: 10, a: 0.7 });
    if (burstParticles.length > 200) burstParticles.splice(0, burstParticles.length - 200);
  }
  hero.addEventListener("click", function (e) {
    if (e.target && e.target.closest && e.target.closest("button,a")) return;
    emitBurst();
  });

  if (finePointer) {
    hero.addEventListener("pointermove", function (e) {
      var rect = hero.getBoundingClientRect();
      var nx = (e.clientX - rect.left) / rect.width - 0.5;
      var ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetYaw = nx * 0.9;
      targetPitch = 0.15 + ny * 0.5;
    });
    hero.addEventListener("pointerleave", function () {
      targetYaw = 0.0;
      targetPitch = 0.15;
    });
  }

  function proj3D(x, y, z, yaw, pitch, scale) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    var x1 = x * cy - z * sy;
    var z1 = x * sy + z * cy;
    var y2 = y * cp - z1 * sp;
    var z2 = y * sp + z1 * cp;
    var fov = 4.6;
    var s = fov / (fov + z2 + 3);
    return { x: W / 2 + x1 * scale * s, y: H / 2 - y2 * scale * s, z: z2, s: s };
  }

  var tStart = performance.now();
  function frame(now) {
    var tSec = (now - tStart) * 0.001;
    ctx.clearRect(0, 0, W, H);

    camYaw += (targetYaw + (reduceMotion ? 0 : Math.sin(tSec * 0.25) * 0.18) - camYaw) * 0.05;
    camPitch += (targetPitch - camPitch) * 0.05;

    var scale = Math.min(W * 0.26, H * 0.42, 260);
    var aRGB = accentRGB();
    var a2RGB = accent2RGB();

    // Ambient glow behind sphere
    var g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, scale * 2.2);
    g.addColorStop(0, "rgba(" + aRGB + ", 0.16)");
    g.addColorStop(0.5, "rgba(" + aRGB + ", 0.05)");
    g.addColorStop(1, "rgba(" + aRGB + ", 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Sphere surface (wireframe grid with morphing radius)
    ctx.lineWidth = 1;
    // Latitude lines
    for (var la = 0; la <= LAT; la++) {
      var phi = (la / LAT) * Math.PI;
      ctx.beginPath();
      var first = true;
      for (var lo = 0; lo <= LON; lo++) {
        var theta = (lo / LON) * Math.PI * 2;
        var disp = 1 + 0.12 * Math.sin(3 * theta + tSec * 1.2) * Math.cos(2 * phi + tSec * 0.7);
        var r = 1.0 * disp;
        var x = r * Math.sin(phi) * Math.cos(theta);
        var y = r * Math.cos(phi);
        var z = r * Math.sin(phi) * Math.sin(theta);
        var p = proj3D(x, y, z, camYaw, camPitch, scale);
        if (first) { ctx.moveTo(p.x, p.y); first = false; }
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = "rgba(" + aRGB + ", 0.22)";
      ctx.stroke();
    }
    // Longitude lines
    for (var lo2 = 0; lo2 < LON; lo2 += 2) {
      var theta2 = (lo2 / LON) * Math.PI * 2;
      ctx.beginPath();
      var first2 = true;
      for (var la2 = 0; la2 <= LAT; la2++) {
        var phi2 = (la2 / LAT) * Math.PI;
        var disp2 = 1 + 0.12 * Math.sin(3 * theta2 + tSec * 1.2) * Math.cos(2 * phi2 + tSec * 0.7);
        var r2 = 1.0 * disp2;
        var x2 = r2 * Math.sin(phi2) * Math.cos(theta2);
        var y2 = r2 * Math.cos(phi2);
        var z2 = r2 * Math.sin(phi2) * Math.sin(theta2);
        var p2 = proj3D(x2, y2, z2, camYaw, camPitch, scale);
        if (first2) { ctx.moveTo(p2.x, p2.y); first2 = false; }
        else ctx.lineTo(p2.x, p2.y);
      }
      ctx.strokeStyle = "rgba(" + aRGB + ", 0.16)";
      ctx.stroke();
    }

    // Orbiting rings
    for (var ring = 0; ring < 3; ring++) {
      var ringTilt = (ring - 1) * 0.6;
      var ringRadius = 1.35 + ring * 0.18;
      ctx.beginPath();
      var firstR = true;
      for (var ri = 0; ri <= 64; ri++) {
        var ang = (ri / 64) * Math.PI * 2 + tSec * (0.4 - ring * 0.12);
        var rx = Math.cos(ang) * ringRadius;
        var rz = Math.sin(ang) * ringRadius;
        var ry = Math.sin(ang * 2 + ring) * 0.15;
        // tilt around x
        var ty = ry * Math.cos(ringTilt) - rz * Math.sin(ringTilt);
        var tz = ry * Math.sin(ringTilt) + rz * Math.cos(ringTilt);
        var pr = proj3D(rx, ty, tz, camYaw, camPitch, scale);
        if (firstR) { ctx.moveTo(pr.x, pr.y); firstR = false; }
        else ctx.lineTo(pr.x, pr.y);
      }
      ctx.strokeStyle = "rgba(" + a2RGB + ", " + (0.35 - ring * 0.08) + ")";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Orbiting particles
    particles.forEach(function (pt) {
      if (!reduceMotion) pt.theta += pt.speed * 0.012;
      var x = pt.r * Math.sin(pt.phi) * Math.cos(pt.theta);
      var y = pt.r * Math.cos(pt.phi);
      var z = pt.r * Math.sin(pt.phi) * Math.sin(pt.theta);
      var pp = proj3D(x, y, z, camYaw, camPitch, scale);
      ctx.fillStyle = "rgba(" + a2RGB + ", 0.7)";
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, pt.size * pp.s, 0, Math.PI * 2);
      ctx.fill();
    });

    // Burst particles
    for (var bi = burstParticles.length - 1; bi >= 0; bi--) {
      var bp = burstParticles[bi];
      if (!reduceMotion) {
        bp.x += bp.vx; bp.y += bp.vy; bp.z += bp.vz;
        bp.vx *= 0.985; bp.vy *= 0.985; bp.vz *= 0.985;
        bp.life -= 0.018;
      }
      if (bp.life <= 0) { burstParticles.splice(bi, 1); continue; }
      var bproj = proj3D(bp.x, bp.y, bp.z, camYaw, camPitch, scale);
      ctx.fillStyle = "rgba(" + aRGB + ", " + (bp.life * 0.9).toFixed(3) + ")";
      ctx.shadowColor = "rgba(" + aRGB + ", 0.8)";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(bproj.x, bproj.y, 2.2 * bproj.s, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Ripples
    for (var ri2 = ripples.length - 1; ri2 >= 0; ri2--) {
      var rp = ripples[ri2];
      rp.r += 4;
      rp.a *= 0.92;
      ctx.strokeStyle = "rgba(" + aRGB + ", " + rp.a.toFixed(3) + ")";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(W / 2, H / 2, rp.r * 1.5, rp.r * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (rp.a < 0.03) ripples.splice(ri2, 1);
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
