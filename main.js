/* Small bits of life: clock, reveal on scroll, copy button,
   and a hand-built 3D world that lives behind the whole page.
   It holds a wireframe globe with orbiting bodies, floating
   wireframe solids, flowing data streams and drifting dust.
   Everything turns on its own, follows the pointer and reacts on click. */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Footer year
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Chennai clock (IST, UTC+5:30)
  var clockEl = document.getElementById("clock");
  function tick() {
    if (!clockEl) return;
    var now = new Date();
    var ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60000);
    var pad = function (n) { return n < 10 ? "0" + n : "" + n; };
    clockEl.textContent = pad(ist.getHours()) + ":" + pad(ist.getMinutes()) + ":" + pad(ist.getSeconds());
  }
  tick();
  setInterval(tick, 1000);

  // Reveal on scroll
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && items.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  // Copy email
  var copyBtn = document.getElementById("copyEmail");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var mail = copyBtn.getAttribute("data-mail") || "";
      var done = function () {
        var old = copyBtn.textContent;
        copyBtn.textContent = "Copied";
        copyBtn.classList.add("done");
        setTimeout(function () { copyBtn.textContent = old; copyBtn.classList.remove("done"); }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(mail).then(done, function () { fallbackCopy(mail); done(); });
      } else {
        fallbackCopy(mail);
        done();
      }
    });
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
  }

  // ---------- 3D world, fixed behind the whole page ----------
  var canvas = document.getElementById("scene");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");

  var W = 0, H = 0, DPR = 1;
  var pts = [];          // globe nodes
  var links = [];        // globe edges
  var satellites = [];   // orbiting bodies
  var solids = [];       // floating wireframe shapes
  var packets = [];      // flowing data trails
  var dust = [];         // depth dust
  var ripples = [];      // click rings

  var INK = "232, 236, 244";
  var ACCENT = "255, 107, 53";
  var GREEN = "45, 212, 191";

  // Deterministic random so the layout is the same on each load
  var seed = 20261222;
  function rnd() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }

  // ----- geometry helpers -----
  function unit(v) {
    var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function closeEdges(verts, maxD) {
    var e = [], lim = maxD * maxD;
    for (var i = 0; i < verts.length; i++) {
      for (var j = i + 1; j < verts.length; j++) {
        var dx = verts[i][0] - verts[j][0];
        var dy = verts[i][1] - verts[j][1];
        var dz = verts[i][2] - verts[j][2];
        if (dx * dx + dy * dy + dz * dz < lim) e.push([i, j]);
      }
    }
    return e;
  }
  function geoCube() {
    var v = [];
    [-1, 1].forEach(function (x) {
      [-1, 1].forEach(function (y) {
        [-1, 1].forEach(function (z) { v.push(unit([x, y, z])); });
      });
    });
    return { v: v, e: closeEdges(v, 1.3) };
  }
  function geoOcta() {
    var v = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    return { v: v, e: closeEdges(v, 1.5) };
  }
  function geoTetra() {
    var v = [unit([1, 1, 1]), unit([1, -1, -1]), unit([-1, 1, -1]), unit([-1, -1, 1])];
    return { v: v, e: closeEdges(v, 1.7) };
  }
  function geoIcosa() {
    var t = (1 + Math.sqrt(5)) / 2;
    var raw = [
      [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
      [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
      [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]
    ];
    var v = raw.map(unit);
    return { v: v, e: closeEdges(v, 1.2) };
  }
  function geoTorus(R, r, seg, tube) {
    var v = [], e = [];
    var norm = R + r;
    for (var i = 0; i < seg; i++) {
      var a = (i / seg) * Math.PI * 2;
      for (var j = 0; j < tube; j++) {
        var b = (j / tube) * Math.PI * 2;
        var rr = R + r * Math.cos(b);
        v.push([rr * Math.cos(a) / norm, r * Math.sin(b) / norm, rr * Math.sin(a) / norm]);
      }
    }
    function idx(i, j) { return (i % seg) * tube + (j % tube); }
    for (var i2 = 0; i2 < seg; i2++) {
      for (var j2 = 0; j2 < tube; j2++) {
        e.push([idx(i2, j2), idx(i2 + 1, j2)]);
        e.push([idx(i2, j2), idx(i2, j2 + 1)]);
      }
    }
    return { v: v, e: e };
  }

  // ----- globe -----
  function buildSphere() {
    pts = [];
    links = [];
    var lats = [-66, -44, -22, 0, 22, 44, 66];
    var count = 26;
    for (var li = 0; li < lats.length; li++) {
      var lat = lats[li] * Math.PI / 180;
      for (var j = 0; j < count; j++) {
        var lon = (j / count) * Math.PI * 2;
        var cosLat = Math.cos(lat);
        pts.push({
          x: cosLat * Math.cos(lon),
          y: Math.sin(lat),
          z: cosLat * Math.sin(lon),
          ring: li,
          ringCount: lats.length,
          amp: 0,
          seed: rnd() * Math.PI * 2,
          pulse: rnd() * Math.PI * 2
        });
      }
    }
    for (var li2 = 0; li2 < lats.length; li2++) {
      for (var j2 = 0; j2 < count; j2++) {
        links.push([li2 * count + j2, li2 * count + ((j2 + 1) % count)]);
      }
    }
    for (var j3 = 0; j3 < count; j3++) {
      for (var k = 0; k < lats.length - 1; k++) {
        links.push([k * count + j3, (k + 1) * count + j3]);
      }
    }
  }

  function buildSatellites() {
    satellites = [];
    var cfg = [
      { radius: 1.50, speed: 0.42, tilt: 0.55, angle: 0.4, size: 4.2, color: ACCENT },
      { radius: 1.74, speed: 0.31, tilt: -0.85, angle: 2.1, size: 3.6, color: GREEN },
      { radius: 1.98, speed: 0.24, tilt: 1.15, angle: 4.0, size: 3.2, color: INK },
      { radius: 2.30, speed: 0.18, tilt: -0.35, angle: 5.2, size: 2.8, color: ACCENT }
    ];
    for (var i = 0; i < cfg.length; i++) {
      satellites.push({
        radius: cfg[i].radius,
        speed: cfg[i].speed,
        tilt: cfg[i].tilt,
        angle: cfg[i].angle,
        size: cfg[i].size,
        color: cfg[i].color,
        wob: rnd() * Math.PI * 2
      });
    }
  }

  // ----- floating wireframe solids -----
  function buildSolids() {
    solids = [];
    var geos = [
      function () { return geoIcosa(); },
      function () { return geoTorus(0.62, 0.24, 12, 5); },
      function () { return geoCube(); },
      function () { return geoOcta(); },
      function () { return geoTetra(); },
      function () { return geoIcosa(); },
      function () { return geoTorus(0.55, 0.20, 10, 5); },
      function () { return geoCube(); },
      function () { return geoOcta(); },
      function () { return geoTetra(); }
    ];
    var spots = [
      [-2.75, -1.05, -0.5, 0.60], [2.35, -1.15, -0.9, 0.50],
      [-1.85, 1.20, -1.0, 0.52], [1.75, 1.25, -0.6, 0.46],
      [-0.55, -1.40, 0.1, 0.38], [0.45, 1.45, -1.3, 0.42],
      [3.00, 0.55, -1.4, 0.58], [-2.95, 0.65, -1.5, 0.52],
      [-2.20, 0.15, 0.6, 0.34], [2.15, 0.20, 0.5, 0.36]
    ];
    var colors = [ACCENT, GREEN, INK, ACCENT, INK, GREEN, ACCENT, INK, GREEN, ACCENT];
    for (var i = 0; i < spots.length; i++) {
      var g = geos[i]();
      var s = spots[i];
      solids.push({
        geo: g,
        hx: s[0], hy: s[1], hz: s[2],
        size: s[3],
        rx: rnd() * Math.PI * 2,
        ry: rnd() * Math.PI * 2,
        rz: rnd() * Math.PI * 2,
        vrx: (rnd() - 0.5) * 0.55 + 0.12,
        vry: (rnd() - 0.5) * 0.75 + 0.15,
        vrz: (rnd() - 0.5) * 0.4,
        phase: rnd() * Math.PI * 2,
        bob: 0.12 + rnd() * 0.14,
        color: colors[i],
        boost: 0
      });
    }
  }

  // ----- flowing data streams -----
  function buildPackets() {
    packets = [];
    var tones = [ACCENT, GREEN, INK, ACCENT, GREEN];
    for (var i = 0; i < 26; i++) {
      packets.push({
        y: (rnd() - 0.5) * 3.0,
        z: -1.4 + rnd() * 2.2,
        speed: (0.35 + rnd() * 0.75) * (i % 2 === 0 ? 1 : -1),
        off: rnd() * 20,
        amp: 0.15 + rnd() * 0.55,
        freq: 0.5 + rnd() * 0.9,
        phase: rnd() * Math.PI * 2,
        color: tones[i % tones.length],
        tail: 8 + Math.floor(rnd() * 6),
        width: 1.1 + rnd() * 1.1
      });
    }
  }

  // ----- dust -----
  function buildDust() {
    dust = [];
    for (var i = 0; i < 80; i++) {
      dust.push({
        x: (rnd() - 0.5) * 7.0,
        y: (rnd() - 0.5) * 4.0,
        z: -1.6 + rnd() * 3.6,
        vx: (rnd() - 0.5) * 0.14,
        vy: (rnd() - 0.5) * 0.14 - 0.025,
        size: 0.8 + rnd() * 1.7,
        tone: rnd() < 0.18 ? ACCENT : (rnd() < 0.34 ? GREEN : INK),
        tw: rnd() * Math.PI * 2
      });
    }
  }

  buildSphere();
  buildSatellites();
  buildSolids();
  buildPackets();
  buildDust();

  var started = false;
  var view = { x: 0.76, y: 0.5, s: 1, a: 1 };

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (started) draw(performance.now());
  }
  resize();
  window.addEventListener("resize", resize);

  // Place of the globe for each section, as fractions of the viewport
  var DESKTOP = {
    top:     { x: 0.76, y: 0.50, s: 1.00, a: 1.00 },
    about:   { x: 0.86, y: 0.50, s: 0.86, a: 0.70 },
    work:    { x: 0.90, y: 0.30, s: 0.78, a: 0.62 },
    marks:   { x: 0.87, y: 0.50, s: 0.86, a: 0.72 },
    contact: { x: 0.52, y: 0.50, s: 1.30, a: 0.55 }
  };
  var MOBILE = {
    top:     { x: 0.50, y: 0.82, s: 0.86, a: 0.70 },
    about:   { x: 0.50, y: 0.50, s: 0.88, a: 0.45 },
    work:    { x: 0.50, y: 0.50, s: 0.88, a: 0.45 },
    marks:   { x: 0.50, y: 0.50, s: 0.88, a: 0.48 },
    contact: { x: 0.50, y: 0.50, s: 1.05, a: 0.42 }
  };

  var sectionIds = ["top", "about", "work", "marks", "contact"];
  var sectionEls = [];
  (function collectSections() {
    for (var i = 0; i < sectionIds.length; i++) {
      var el = document.getElementById(sectionIds[i]);
      if (el) sectionEls.push({ id: sectionIds[i], el: el });
    }
  })();

  function currentKeyframe() {
    var table = W < 760 ? MOBILE : DESKTOP;
    var mid = window.scrollY + H * 0.45;
    var bestId = "top";
    var bestDist = Infinity;
    for (var i = 0; i < sectionEls.length; i++) {
      var r = sectionEls[i].el.getBoundingClientRect();
      var top = r.top + window.scrollY;
      var bottom = top + r.height;
      var d = mid < top ? top - mid : (mid > bottom ? mid - bottom : 0);
      if (d < bestDist) { bestDist = d; bestId = sectionEls[i].id; }
    }
    return table[bestId] || table.top;
  }

  var pointer = { x: -9999, y: -9999, nx: 0, ny: 0, active: false };
  var tiltX = 0, tiltY = 0;
  var yaw = 0.4;
  var last = performance.now();
  var lastScroll = window.scrollY;

  window.addEventListener("pointermove", function (e) {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.nx = (e.clientX / W - 0.5) * 2;
    pointer.ny = (e.clientY / H - 0.5) * 2;
    pointer.active = true;
  });
  document.addEventListener("pointerleave", function () {
    pointer.active = false;
    pointer.nx = 0;
    pointer.ny = 0;
  });
  window.addEventListener("pointerdown", function (e) {
    if (e.target && e.target.closest && e.target.closest("a, button, input, textarea, select, label")) return;
    burst(e.clientX, e.clientY);
  });

  function burst(px, py) {
    var bx = typeof px === "number" ? px : (pointer.active ? pointer.x : W / 2);
    var by = typeof py === "number" ? py : (pointer.active ? pointer.y : H / 2);
    var now = performance.now() / 1000;
    for (var i = 0; i < pts.length; i++) pts[i].amp = 0.10 + Math.random() * 0.24;
    for (var s = 0; s < solids.length; s++) solids[s].boost = 1;
    ripples.push({ x: bx, y: by, t0: now });
  }

  function wrap(v, lo, hi) {
    var span = hi - lo;
    return ((((v - lo) % span) + span) % span) + lo;
  }

  function draw(nowMs) {
    var dt = Math.min((nowMs - last) / 1000, 0.05);
    last = nowMs;

    if (W > 0 && H > 0) {
      ctx.clearRect(0, 0, W, H);

      var t = nowMs / 1000;
      var scrollNow = window.scrollY;
      var scrollDiff = scrollNow - lastScroll;
      lastScroll = scrollNow;
      if (!reduceMotion) yaw += dt * 0.30 + scrollDiff * 0.0011;

      // Smooth move of the globe toward the active section's place
      var key = currentKeyframe();
      var ease = Math.min(1, dt * 2.6);
      view.x += (key.x - view.x) * ease;
      view.y += (key.y - view.y) * ease;
      view.s += (key.s - view.s) * ease;
      view.a += (key.a - view.a) * ease;

      // Tilt toward pointer
      var tX = pointer.active ? pointer.ny * 0.8 : 0;
      var tY = pointer.active ? pointer.nx * 1.2 : 0;
      tiltX += (tX - tiltX) * Math.min(1, dt * 4);
      tiltY += (tY - tiltY) * Math.min(1, dt * 4);

      var narrow = W < 760;
      var cx = W * view.x + (pointer.active ? -pointer.nx * 12 : 0);
      var cy = H * view.y + (pointer.active ? -pointer.ny * 12 : 0);
      var baseR = narrow ? Math.min(W * 0.30, H * 0.24) : Math.min(W * 0.16, H * 0.33);
      var R = Math.max(40, baseR * view.s);

      // ----- world camera for the full-page layer -----
      var aspect = W / H;
      var fitX = Math.min(1, aspect / 1.6);
      var S = H * 1.05;
      var D = 4.2;
      var wcx = W / 2;
      var wcy = H / 2;
      var worldYaw = (pointer.active ? pointer.nx * 0.35 : 0) + Math.sin(t * 0.17) * 0.14 + scrollNow * 0.00045;
      var worldPitch = (pointer.active ? -pointer.ny * 0.22 : 0) + Math.sin(t * 0.23) * 0.05;
      var cWY = Math.cos(worldYaw), sWY = Math.sin(worldYaw);
      var cWP = Math.cos(worldPitch), sWP = Math.sin(worldPitch);
      var scrollLift = scrollNow * 0.0011;

      function worldPoint(x, y, z) {
        // rotate around Y, then X
        var x1 = x * cWY - z * sWY;
        var z1 = x * sWY + z * cWY;
        var y2 = y * cWP - z1 * sWP;
        var z2 = y * sWP + z1 * cWP;
        var k = S / (D - z2);
        return { x: wcx + x1 * k, y: wcy + y2 * k, k: k, z: z2 };
      }

      // ---- Dust ----
      for (var u = 0; u < dust.length; u++) {
        var m = dust[u];
        if (!reduceMotion) {
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          if (m.x > 3.5) m.x = -3.5;
          if (m.x < -3.5) m.x = 3.5;
          if (m.y > 2.0) m.y = -2.0;
          if (m.y < -2.0) m.y = 2.0;
          m.vx *= (1 - dt * 0.5);
          m.vy = m.vy * (1 - dt * 0.5) - dt * 0.003;
        }
        var py0 = wrap(m.y - scrollLift * 0.6 + 2.0, 0, 4.0) - 2.0;
        var dp = worldPoint(m.x * fitX * 1.05, py0, m.z);
        var depth01 = Math.max(0, Math.min(1, (dp.z + 2.0) / 4.0));
        var tw = 0.65 + 0.35 * Math.sin(t * 1.7 + m.tw);
        var dop = (0.06 + (1 - depth01) * 0.34) * tw;
        if (dop <= 0.01) continue;
        ctx.fillStyle = "rgba(" + m.tone + ", " + dop.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(dp.x, dp.y, Math.max(0.5, m.size * dp.k * 0.0045), 0, Math.PI * 2);
        ctx.fill();
      }

      // ---- Flowing data streams ----
      var range = aspect * 3.5 + 1.4;
      for (var pk = 0; pk < packets.length; pk++) {
        var pkt = packets[pk];
        function trailPos(dtBack) {
          var tt = t - dtBack;
          var px = ((pkt.off + tt * pkt.speed) % (range * 2) + range * 2) % (range * 2) - range;
          var py = pkt.y + Math.sin(tt * pkt.freq + pkt.phase) * pkt.amp;
          var pz = pkt.z + Math.cos(tt * pkt.freq * 0.7 + pkt.phase) * 0.35;
          return worldPoint(px, py - scrollLift * 0.4, pz);
        }
        var prev = trailPos(0);
        for (var tr = 1; tr <= pkt.tail; tr++) {
          var cur = trailPos(tr * 0.045);
          var fade = 1 - tr / (pkt.tail + 1);
          var pa = fade * fade * 0.62;
          ctx.strokeStyle = "rgba(" + pkt.color + ", " + pa.toFixed(3) + ")";
          ctx.lineWidth = pkt.width * (0.5 + fade * 0.7);
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(cur.x, cur.y);
          ctx.stroke();
          prev = cur;
        }
        var head = trailPos(0);
        ctx.fillStyle = "rgba(" + pkt.color + ", 0.85)";
        ctx.beginPath();
        ctx.arc(head.x, head.y, pkt.width * 1.15, 0, Math.PI * 2);
        ctx.fill();
      }

      // ---- Floating wireframe solids ----
      for (var so = 0; so < solids.length; so++) {
        var ob = solids[so];
        var spin = 1 + ob.boost * 2.2;
        if (!reduceMotion) {
          ob.rx += dt * ob.vrx * spin;
          ob.ry += dt * ob.vry * spin;
          ob.rz += dt * ob.vrz * spin;
          ob.boost *= Math.max(0, 1 - dt * 1.6);
        }
        var bobY = Math.sin(t * 0.55 + ob.phase) * ob.bob;
        var oy = wrap(ob.hy + bobY - scrollLift, -1.9, 1.9);
        var ox = ob.hx + Math.sin(t * 0.27 + ob.phase) * 0.22;
        var crx = Math.cos(ob.rx), srx = Math.sin(ob.rx);
        var cry = Math.cos(ob.ry), sry = Math.sin(ob.ry);
        var crz = Math.cos(ob.rz), srz = Math.sin(ob.rz);
        var gv = ob.geo.v;
        var proj = new Array(gv.length);
        for (var vi = 0; vi < gv.length; vi++) {
          var v = gv[vi];
          var x0 = v[0] * ob.size, y0 = v[1] * ob.size, z0 = v[2] * ob.size;
          // local spin: Z, then Y, then X
          var xA = x0 * crz - y0 * srz;
          var yA = x0 * srz + y0 * crz;
          var xB = xA * cry + z0 * sry;
          var zB = -xA * sry + z0 * cry;
          var yC = yA * crx - zB * srx;
          var zC = yA * srx + zB * crx;
          var wp = worldPoint(ox * fitX + xB, oy + yC, ob.hz + zC);
          proj[vi] = wp;
        }
        var edges = ob.geo.e;
        for (var ei = 0; ei < edges.length; ei++) {
          var A = proj[edges[ei][0]];
          var B = proj[edges[ei][1]];
          var ez = (A.z + B.z) * 0.5;
          var ea = (0.55 - ez * 0.13) * 0.62;
          if (ea < 0.03) continue;
          ctx.strokeStyle = "rgba(" + ob.color + ", " + ea.toFixed(3) + ")";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(A.x, A.y);
          ctx.lineTo(B.x, B.y);
          ctx.stroke();
        }
        // vertices as small dots
        for (var vd = 0; vd < proj.length; vd++) {
          var q2 = proj[vd];
          var va = (0.5 - q2.z * 0.1) * 0.8;
          if (va < 0.05) continue;
          ctx.fillStyle = "rgba(" + ob.color + ", " + va.toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(q2.x, q2.y, Math.max(1.2, q2.k * 0.0085), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // ----- globe -----
      var yawNow = yaw + tiltY;
      var pitch = tiltX * 0.7 + Math.sin(t * 0.35) * 0.05;
      var cosY = Math.cos(yawNow), sinY = Math.sin(yawNow);
      var cosP = Math.cos(pitch), sinP = Math.sin(pitch);
      var fov = 560;
      var alphaAll = view.a;

      // globe orbit rings
      for (var or = 0; or < satellites.length; or++) {
        var os = satellites[or];
        var segs = 56;
        ctx.strokeStyle = "rgba(" + os.color + ", " + (0.13 * alphaAll).toFixed(3) + ")";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (var sg = 0; sg <= segs; sg++) {
          var oa = (sg / segs) * Math.PI * 2;
          var oxr = Math.cos(oa) * os.radius;
          var ozr = Math.sin(oa) * os.radius;
          var ty = -ozr * Math.sin(os.tilt);
          var tz = ozr * Math.cos(os.tilt);
          var rxx = oxr * cosY - tz * sinY;
          var rzz = oxr * sinY + tz * cosY;
          var oyy = ty * cosP - rzz * sinP;
          var ozz = ty * sinP + rzz * cosP;
          var osc = fov / (fov + ozz * R);
          var opx = cx + rxx * R * osc;
          var opy = cy + oyy * R * osc;
          if (sg === 0) ctx.moveTo(opx, opy);
          else ctx.lineTo(opx, opy);
        }
        ctx.stroke();
      }

      // project globe nodes
      var projected = new Array(pts.length);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var rad = 1;
        if (p.amp > 0.001) {
          var age = t - (ripples.length ? ripples[ripples.length - 1].t0 : t);
          var wave = p.amp * Math.exp(-age * 2.6) * Math.cos(age * 11);
          rad += wave;
          if (Math.abs(wave) < 0.002 && age > 1.5) p.amp = 0;
        }
        rad += Math.sin(t * 0.9 + p.seed) * 0.018;
        rad += Math.max(0, Math.sin(t * 1.4 + p.pulse)) * 0.014;

        var x1 = p.x * cosY - p.z * sinY;
        var z1 = p.x * sinY + p.z * cosY;
        var y2 = p.y * cosP - z1 * sinP;
        var z2 = p.y * sinP + z1 * cosP;
        var scale = fov / (fov + z2 * R);
        projected[i] = {
          x: cx + x1 * R * rad * scale,
          y: cy + y2 * R * rad * scale,
          z: z2,
          scale: scale
        };
      }

      // push globe nodes away from the pointer
      if (pointer.active) {
        for (var rp = 0; rp < projected.length; rp++) {
          var q0 = projected[rp];
          var ddx = q0.x - pointer.x;
          var ddy = q0.y - pointer.y;
          var d2 = ddx * ddx + ddy * ddy;
          var reach = 160;
          if (d2 < reach * reach && d2 > 0.01) {
            var dist0 = Math.sqrt(d2);
            var push = 1 - dist0 / reach;
            q0.x += (ddx / dist0) * push * push * 24;
            q0.y += (ddy / dist0) * push * push * 24;
          }
        }
      }

      // click ripple rings
      for (var rr = ripples.length - 1; rr >= 0; rr--) {
        var rip = ripples[rr];
        var rage = t - rip.t0;
        if (rage > 1.3) { ripples.splice(rr, 1); continue; }
        for (var kR = 0; kR < 3; kR++) {
          var rAge = rage - kR * 0.13;
          if (rAge <= 0) continue;
          var rRad = 12 + rAge * 280 * (1 - kR * 0.2);
          var rOp = Math.max(0, 1 - rAge / 1.1) * 0.5;
          ctx.strokeStyle = "rgba(" + (kR === 1 ? GREEN : ACCENT) + ", " + rOp.toFixed(3) + ")";
          ctx.lineWidth = 1.8 - kR * 0.5;
          ctx.beginPath();
          ctx.arc(rip.x, rip.y, rRad, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // globe edges
      ctx.lineWidth = 1;
      for (var l = 0; l < links.length; l++) {
        var a = projected[links[l][0]];
        var b = projected[links[l][1]];
        var depth = (a.z + b.z) * 0.5;
        var alpha = (0.20 - depth * 0.11) * alphaAll;
        if (alpha < 0.02) continue;
        ctx.strokeStyle = "rgba(" + INK + ", " + alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // pointer to nearby globe nodes
      if (pointer.active) {
        for (var pl = 0; pl < projected.length; pl++) {
          var qp = projected[pl];
          var lx = qp.x - pointer.x;
          var ly = qp.y - pointer.y;
          var ld = Math.sqrt(lx * lx + ly * ly);
          if (ld < 180) {
            var la = (1 - ld / 180) * 0.5 * alphaAll;
            ctx.strokeStyle = "rgba(" + ACCENT + ", " + la.toFixed(3) + ")";
            ctx.beginPath();
            ctx.moveTo(pointer.x, pointer.y);
            ctx.lineTo(qp.x, qp.y);
            ctx.stroke();
          }
        }
      }

      // globe dots
      for (var d = 0; d < projected.length; d++) {
        var q = projected[d];
        var front = (q.z + 1) / 2;
        var r = (1.3 + front * 2.4) * q.scale;
        var near = 0;
        if (pointer.active) {
          var ndx = q.x - pointer.x;
          var ndy = q.y - pointer.y;
          var nd = Math.sqrt(ndx * ndx + ndy * ndy);
          near = Math.max(0, 1 - nd / 130);
          r += near * 2.6;
        }
        var ring = pts[d].ring;
        var ringCount = pts[d].ringCount;
        var color = INK;
        if (ring === 3) color = ACCENT;
        else if (ring === 0 || ring === ringCount - 1) color = GREEN;

        var op = (0.28 + front * 0.68 + near * 0.3) * alphaAll;
        if (op > 1) op = 1;
        ctx.fillStyle = "rgba(" + color + ", " + op.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(q.x, q.y, r, 0, Math.PI * 2);
        ctx.fill();

        if (near > 0.35 && alphaAll > 0.3) {
          ctx.strokeStyle = "rgba(" + ACCENT + ", " + (near * 0.55 * alphaAll).toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(q.x, q.y, r + 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // orbiting satellites with trails
      for (var s = 0; s < satellites.length; s++) {
        var sat = satellites[s];
        if (!reduceMotion) sat.angle += dt * sat.speed;
        for (var tr2 = 7; tr2 >= 0; tr2--) {
          var ang = sat.angle - tr2 * 0.075;
          var sx = Math.cos(ang) * sat.radius;
          var sz = Math.sin(ang) * sat.radius;
          var ty2 = -sz * Math.sin(sat.tilt);
          var tz2 = sz * Math.cos(sat.tilt);
          var xr = sx * Math.cos(yawNow * 0.6) - tz2 * Math.sin(yawNow * 0.6);
          var zr = sx * Math.sin(yawNow * 0.6) + tz2 * Math.cos(yawNow * 0.6);
          var yr = ty2 * cosP - zr * sinP;
          var zrr = ty2 * sinP + zr * cosP;
          var sc = fov / (fov + zrr * R);
          var px = cx + xr * R * sc;
          var py = cy + yr * R * sc;
          var size = sat.size * sc * (1 - tr2 * 0.11);
          var a2 = (tr2 === 0 ? 0.92 : 0.20 - tr2 * 0.024) * (0.55 + (zrr + 1) * 0.25) * (0.5 + alphaAll * 0.5);
          if (a2 <= 0) continue;
          ctx.fillStyle = "rgba(" + sat.color + ", " + a2.toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(px, py, Math.max(size, 0.6), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // soft shadow under the globe
      ctx.fillStyle = "rgba(" + INK + ", " + (0.07 * alphaAll).toFixed(3) + ")";
      ctx.beginPath();
      ctx.ellipse(cx, cy + R * 1.28, R * 0.72, R * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function frame(nowMs) {
    draw(nowMs);
    requestAnimationFrame(frame);
  }
  // ---------- Interactive 3D tilt cards (pointer devices only) ----------
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!reduceMotion && finePointer) {
    var tiltTargets = document.querySelectorAll(".project, .oss-list, .contact-list");
    tiltTargets.forEach(function (card) {
      card.classList.add("tilt-card");
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        var ry = (px - 0.5) * 6.5;
        var rx = (0.5 - py) * 5.5;
        card.style.setProperty("--rx", rx.toFixed(2) + "deg");
        card.style.setProperty("--ry", ry.toFixed(2) + "deg");
        card.style.setProperty("--tz", "8px");
        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        card.classList.add("is-tilting");
      });
      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
        card.style.setProperty("--tz", "0px");
        card.classList.remove("is-tilting");
      });
    });
  }

  started = true;
  frame(performance.now());
})();
