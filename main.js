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

  // ---------- Theme toggle (dark / light) ----------
  var themeToggle = document.getElementById("themeToggle");
  function currentTheme() { return document.documentElement.getAttribute("data-theme") || "dark"; }
  function updateMetaTheme() {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", currentTheme() === "light" ? "#f0efe6" : "#080a07");
  }
  function setThemeMode(mode) {
    var m = mode === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", m);
    try { localStorage.setItem("theme", m); } catch (e) {}
    updateMetaTheme();
  }
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      setThemeMode(currentTheme() === "dark" ? "light" : "dark");
    });
  }
  try {
    var saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") setThemeMode(saved);
  } catch (e) {}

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

  // ---------- Scroll: progress, topbar, active section, rail, 3D morph ----------
  var progressEl = document.getElementById("scrollProgress");
  var topbar = document.getElementById("topbar");
  var SECTION_IDS = ["hero", "about", "projects", "lab", "opensource", "academics", "contact"];
  var sections = SECTION_IDS.map(function (id) { return document.getElementById(id); });
  var railLinks = document.querySelectorAll(".rail a");
  var activeSection = "hero";

  function updateScroll() {
    if (progressEl) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progressEl.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0).toFixed(1) + "%";
    }
    if (topbar) topbar.classList.toggle("scrolled", window.scrollY > 12);
    var mid = window.innerHeight * 0.5;
    var current = "hero";
    for (var i = 0; i < sections.length; i++) {
      var s = sections[i];
      if (!s) continue;
      var r = s.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) { current = SECTION_IDS[i]; break; }
    }
    if (current !== activeSection) {
      activeSection = current;
      railLinks.forEach(function (a) {
        a.classList.toggle("active", a.getAttribute("data-rail") === current);
      });
    }
  }

  // ---------- Reveal on scroll ----------
  if (!reduceMotion && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".work-card, .oss-card, .spec-card, .lab-shell, .about-grid").forEach(function (el) {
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
      document.querySelectorAll(".work-card").forEach(function (card) {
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
    document.getElementById("simOutput").textContent = "Ready. Press Run to trace " + name + "...";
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
  if (SIMS[activeSim]) loadSim("querylens", !reduceMotion);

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
      if (!cmdBackdrop || cmdBackdrop.hidden) openCmd(); else closeCmd();
    } else if (e.key === "Escape") {
      closeCmd();
      closeDrawer();
    }
  });

  // ---------- Kinetic hero letters (magnetic) ----------
  var kineticChars = [];
  if (!reduceMotion) {
    document.querySelectorAll("[data-kinetic]").forEach(function (line) {
      var walk = function (node) {
        var children = Array.prototype.slice.call(node.childNodes);
        children.forEach(function (child) {
          if (child.nodeType === 3) {
            var frag = document.createDocumentFragment();
            var text = child.nodeValue;
            for (var i = 0; i < text.length; i++) {
              var ch = text[i];
              if (ch === " ") { frag.appendChild(document.createTextNode(" ")); continue; }
              var sp = document.createElement("span");
              sp.className = "kc";
              sp.textContent = ch;
              frag.appendChild(sp);
              kineticChars.push(sp);
            }
            node.replaceChild(frag, child);
          } else if (child.nodeType === 1 && child.tagName !== "EM") {
            walk(child);
          } else if (child.nodeType === 1) {
            walk(child);
          }
        });
      };
      walk(line);
    });
  }
  if (finePointer && !reduceMotion && kineticChars.length) {
    var magneticRects = [];
    var measureChars = function () {
      magneticRects = kineticChars.map(function (sp) { return sp.getBoundingClientRect(); });
    };
    measureChars();
    window.addEventListener("resize", measureChars);
    window.addEventListener("scroll", function () {
      for (var i = 0; i < kineticChars.length; i++) {
        kineticChars[i].style.transform = "";
      }
      measureChars();
    }, { passive: true });
    window.addEventListener("pointermove", function (e) {
      for (var i = 0; i < kineticChars.length; i++) {
        var r = magneticRects[i];
        var cx = r.left + r.width / 2;
        var cy = r.top + r.height / 2;
        var dx = cx - e.clientX;
        var dy = cy - e.clientY;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 110 && dist > 0.1 && r.bottom > -50 && r.top < window.innerHeight + 50) {
          var force = (1 - dist / 110) * 9;
          kineticChars[i].style.transform = "translate(" + ((dx / dist) * force).toFixed(2) + "px," + ((dy / dist) * force).toFixed(2) + "px)";
        } else if (kineticChars[i].style.transform) {
          kineticChars[i].style.transform = "";
        }
      }
    }, { passive: true });
  }

  // ---------- Full-page 3D signal field (morphs with scroll) ----------
  var canvas = document.getElementById("bgCanvas");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var W = 0, H = 0, DPR = 1;
  var camYaw = 0, camPitch = 0.26;
  var targetYaw = 0, targetPitch = 0.26;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  function accentRGB() { return currentTheme() === "light" ? "70, 106, 0" : "201, 255, 59"; }
  function accent2RGB() { return currentTheme() === "light" ? "11, 122, 138" : "85, 224, 255"; }

  // Slide the field right on wide screens so text stays readable
  function fieldCenter() {
    if (W > 1024) return { x: W * 0.71, y: H * 0.48 };
    return { x: W * 0.5, y: H * 0.40 };
  }
  function fieldScale() {
    return Math.max(110, Math.min(Math.min(W, H) * 0.24, 280));
  }

  // ---- Parametric shapes: sphere, torus, cube, octahedron ----
  function shapeSphere(u, v) {
    var phi = Math.PI * u, th = Math.PI * 2 * v;
    return [Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th) * 0.92];
  }
  function shapeTorus(u, v) {
    var a = Math.PI * 2 * u, b = Math.PI * 2 * v;
    var R = 0.80, r = 0.34;
    return [(R + r * Math.cos(a)) * Math.cos(b), r * Math.sin(a), (R + r * Math.cos(a)) * Math.sin(b)];
  }
  function shapeCube(u, v) {
    var p = shapeSphere(u, v);
    var m = Math.max(Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2])) || 1;
    return [(p[0] / m) * 0.86, (p[1] / m) * 0.86, (p[2] / m) * 0.86];
  }
  function shapeOcta(u, v) {
    var p = shapeSphere(u, v);
    var s = Math.abs(p[0]) + Math.abs(p[1]) + Math.abs(p[2]) || 1;
    return [(p[0] / s) * 1.06, (p[1] / s) * 1.06, (p[2] / s) * 1.06];
  }
  var SHAPES = [shapeSphere, shapeTorus, shapeCube, shapeOcta];
  var SECTION_SHAPE = { hero: 0, about: 1, projects: 2, lab: 3, opensource: 2, academics: 1, contact: 0 };

  var NU = 16, NV = 28;
  var gridPts = []; // reused [i][j] = {x,y,z}
  for (var gi = 0; gi <= NU; gi++) {
    gridPts[gi] = [];
    for (var gj = 0; gj <= NV; gj++) gridPts[gi][gj] = [0, 0, 0];
  }

  var shapeFrom = 0, shapeTo = 0, shapeBlend = 1;
  function shapeTargetForSection(name) {
    return SECTION_SHAPE[name] !== undefined ? SECTION_SHAPE[name] : 0;
  }
  // hook into scroll updates
  var prevScrollUpdate = updateScroll;
  updateScroll = function () {
    prevScrollUpdate();
    var target = shapeTargetForSection(activeSection);
    if (target !== shapeTo) {
      shapeFrom = shapeBlend > 0.5 ? shapeTo : shapeFrom;
      shapeTo = target;
      shapeBlend = 0;
    }
  };
  window.addEventListener("scroll", updateScroll, { passive: true });
  updateScroll();

  // Ambient drifting dust points
  var dust = [];
  for (var di = 0; di < 70; di++) {
    var th = Math.random() * Math.PI * 2;
    var ph = Math.acos(2 * Math.random() - 1);
    var rr = 1.45 + Math.random() * 1.5;
    dust.push({
      th: th, ph: ph, r: rr,
      sp: 0.08 + Math.random() * 0.22,
      size: 0.6 + Math.random() * 1.2
    });
  }

  var pulses = [];
  function emitPulse() {
    pulses.push({ r: 8, a: 0.75 });
    if (pulses.length > 5) pulses.shift();
  }
  var heroEl = document.getElementById("hero");
  if (heroEl) {
    heroEl.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest("button,a")) return;
      emitPulse();
    });
  }

  if (finePointer) {
    window.addEventListener("pointermove", function (e) {
      var nx = e.clientX / W - 0.5;
      var ny = e.clientY / H - 0.5;
      targetYaw = nx * 0.7;
      targetPitch = 0.26 + ny * 0.35;
    }, { passive: true });
  }

  function project(x, y, z, yaw, pitch, scale, cx, cy) {
    var cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    var x1 = x * cyaw - z * syaw;
    var z1 = x * syaw + z * cyaw;
    var y2 = y * cp - z1 * sp;
    var z2 = y * sp + z1 * cp;
    var fov = 3.6;
    var pf = fov / (fov + z2 + 2.6);
    return { x: cx + x1 * scale * pf, y: cy - y2 * scale * pf, z: z2, s: pf };
  }

  var tStart = performance.now();
  var lastT = tStart;
  function frame(now) {
    var tSec = (now - tStart) * 0.001;
    var dt = Math.min((now - lastT) * 0.001, 0.05);
    lastT = now;

    // shape morph interpolation
    if (shapeBlend < 1) shapeBlend = Math.min(1, shapeBlend + dt * 1.8);
    if (shapeBlend >= 1 && shapeFrom !== shapeTo) shapeFrom = shapeTo;
    var blend = shapeBlend * shapeBlend * (3 - 2 * shapeBlend);

    camYaw += (targetYaw + (reduceMotion ? 0 : Math.sin(tSec * 0.22) * 0.2) - camYaw) * 0.05;
    camPitch += (targetPitch - camPitch) * 0.05;

    ctx.clearRect(0, 0, W, H);

    var c = fieldCenter();
    var scale = fieldScale();
    var yaw = camYaw + (reduceMotion ? 0 : tSec * 0.14);
    var pitch = camPitch;
    var aRGB = accentRGB();
    var a2RGB = accent2RGB();
    var fA = SHAPES[shapeFrom], fB = SHAPES[shapeTo];

    // soft glow behind the field
    var g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, scale * 2.4);
    g.addColorStop(0, "rgba(" + aRGB + ", 0.10)");
    g.addColorStop(0.55, "rgba(" + aRGB + ", 0.03)");
    g.addColorStop(1, "rgba(" + aRGB + ", 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // build morphed lattice
    for (var i = 0; i <= NU; i++) {
      var u = i / NU;
      for (var j = 0; j <= NV; j++) {
        var v = j / NV;
        var pa = fA(u, v);
        var pb = fB(u, v);
        var x = pa[0] + (pb[0] - pa[0]) * blend;
        var y = pa[1] + (pb[1] - pa[1]) * blend;
        var z = pa[2] + (pb[2] - pa[2]) * blend;
        var pr = project(x, y, z, yaw, pitch, scale, c.x, c.y);
        gridPts[i][j][0] = pr.x;
        gridPts[i][j][1] = pr.y;
        gridPts[i][j][2] = pr.z;
      }
    }

    // wireframe lines (every 2nd line each way)
    ctx.lineCap = "round";
    var USTEP = 2;
    function depthAlpha(z) {
      var t = 1 - Math.max(0, Math.min(1, (z + 1.3) / 2.4));
      return 0.10 + t * 0.42;
    }
    // u-lines
    for (var lj = 0; lj <= NV; lj += USTEP) {
      for (var li = 0; li < NU; li++) {
        var p1 = gridPts[li][lj], p2 = gridPts[li + 1][lj];
        var zAvg = (p1[2] + p2[2]) / 2;
        var al = depthAlpha(zAvg);
        ctx.strokeStyle = "rgba(" + aRGB + ", " + al.toFixed(3) + ")";
        ctx.lineWidth = 0.7 + (1 - al) * 0.9;
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
      }
    }
    // v-lines
    for (var li2 = 0; li2 <= NU; li2 += USTEP) {
      for (var lj2 = 0; lj2 < NV; lj2++) {
        var q1 = gridPts[li2][lj2], q2 = gridPts[li2][lj2 + 1];
        var zAvg2 = (q1[2] + q2[2]) / 2;
        var al2 = depthAlpha(zAvg2);
        ctx.strokeStyle = "rgba(" + aRGB + ", " + (al2 * 0.85).toFixed(3) + ")";
        ctx.lineWidth = 0.7 + (1 - al2) * 0.8;
        ctx.beginPath();
        ctx.moveTo(q1[0], q1[1]);
        ctx.lineTo(q2[0], q2[1]);
        ctx.stroke();
      }
    }

    // glowing nodes at lattice crossings
    for (var ni = 0; ni <= NU; ni += 4) {
      for (var nj = 0; nj <= NV; nj += 4) {
        var np = gridPts[ni][nj];
        var na = depthAlpha(np[2]);
        ctx.fillStyle = "rgba(" + a2RGB + ", " + (na * 1.5).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(np[0], np[1], 1.5 + na * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // drifting dust points in 3D
    for (var k = 0; k < dust.length; k++) {
      var d = dust[k];
      if (!reduceMotion) d.th += d.sp * 0.01;
      var dx = d.r * Math.sin(d.ph) * Math.cos(d.th);
      var dy = d.r * Math.cos(d.ph);
      var dz = d.r * Math.sin(d.ph) * Math.sin(d.th);
      var dp = project(dx, dy, dz, yaw * 0.8, pitch * 0.6, scale, c.x, c.y);
      ctx.fillStyle = "rgba(" + a2RGB + ", " + (0.22 + 0.4 * dp.s).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(dp.x, dp.y, d.size * dp.s, 0, Math.PI * 2);
      ctx.fill();
    }

    // click pulses
    for (var pi = pulses.length - 1; pi >= 0; pi--) {
      var pl = pulses[pi];
      pl.r += 5;
      pl.a *= 0.92;
      ctx.strokeStyle = "rgba(" + aRGB + ", " + pl.a.toFixed(3) + ")";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(c.x, c.y, pl.r, 0, Math.PI * 2);
      ctx.stroke();
      if (pl.a < 0.03) pulses.splice(pi, 1);
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
