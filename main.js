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

  // ---------- Scroll: progress, topbar, active section, rail ----------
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
  window.addEventListener("scroll", updateScroll, { passive: true });
  updateScroll();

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

  // ---------- 3D tilt on project cards ----------
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".work-card").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty("--ry", (px * 7).toFixed(2) + "deg");
        card.style.setProperty("--rx", (-py * 6).toFixed(2) + "deg");
      });
      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--ry", "0deg");
        card.style.setProperty("--rx", "0deg");
      });
    });
  }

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
})();
