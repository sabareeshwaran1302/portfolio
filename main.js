/* Small bits of life: clock, reveal on scroll, copy button,
   and a hand-built 3D dot sphere that lives behind the whole page.
   It follows the pointer, moves as you scroll, and shakes on click. */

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

  // ---------- 3D dot sphere, fixed behind the whole page ----------
  var canvas = document.getElementById("scene");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");

  var W = 0, H = 0, DPR = 1;
  var pts = [];
  var links = [];
  var satellites = [];

  var INK = "23, 20, 15";
  var ACCENT = "200, 67, 31";
  var GREEN = "30, 77, 62";

  function buildSphere() {
    pts = [];
    links = [];
    var lats = [-60, -30, 0, 30, 60];
    var count = 24;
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
          lonIdx: j,
          amp: 0,
          phase: 0,
          seed: Math.random() * Math.PI * 2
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
    for (var i = 0; i < 3; i++) {
      satellites.push({
        radius: 1.55 + i * 0.22,
        speed: 0.35 - i * 0.08,
        tilt: 0.5 + i * 0.55,
        angle: i * 2.1,
        size: 4 - i * 0.6,
        color: i === 0 ? ACCENT : (i === 1 ? GREEN : INK)
      });
    }
  }

  buildSphere();
  buildSatellites();

  var started = false;
  var view = { x: 0.75, y: 0.5, s: 1, a: 1 };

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

  // Place of the sphere for each section, as fractions of the viewport
  var DESKTOP = {
    top:     { x: 0.75, y: 0.50, s: 1.00, a: 1.00 },
    about:   { x: 0.84, y: 0.50, s: 0.86, a: 0.52 },
    work:    { x: 0.90, y: 0.26, s: 0.78, a: 0.44 },
    marks:   { x: 0.86, y: 0.50, s: 0.86, a: 0.55 },
    contact: { x: 0.50, y: 0.50, s: 1.38, a: 0.34 }
  };
  var MOBILE = {
    top:     { x: 0.50, y: 0.80, s: 0.86, a: 0.62 },
    about:   { x: 0.50, y: 0.50, s: 0.88, a: 0.34 },
    work:    { x: 0.50, y: 0.50, s: 0.88, a: 0.34 },
    marks:   { x: 0.50, y: 0.50, s: 0.88, a: 0.36 },
    contact: { x: 0.50, y: 0.50, s: 1.05, a: 0.30 }
  };

  var sectionIds = ["top", "about", "work", "marks", "contact"];
  var sectionEls = [];
  function collectSections() {
    sectionEls = [];
    for (var i = 0; i < sectionIds.length; i++) {
      var el = document.getElementById(sectionIds[i]);
      if (el) sectionEls.push({ id: sectionIds[i], el: el });
    }
  }
  collectSections();

  // Pick the keyframe of the section nearest the middle of the screen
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
      // slight preference to the section that contains the middle
      if (d < bestDist) { bestDist = d; bestId = sectionEls[i].id; }
    }
    return table[bestId] || table.top;
  }

  var pointer = { x: -9999, y: -9999, nx: 0, ny: 0, active: false };
  var tiltX = 0, tiltY = 0;
  var yaw = 0.4;
  var last = performance.now();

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
    burst();
  });

  // Click burst: waves start from where the pointer is
  var burstX = 0, burstY = 0, burstT = -10;
  function burst() {
    burstX = pointer.active ? pointer.x : W / 2;
    burstY = pointer.active ? pointer.y : H / 2;
    burstT = performance.now() / 1000;
    for (var i = 0; i < pts.length; i++) {
      pts[i].amp = 0.10 + Math.random() * 0.22;
    }
  }

  function draw(nowMs) {
    var dt = Math.min((nowMs - last) / 1000, 0.05);
    last = nowMs;

    if (W > 0 && H > 0) {
      ctx.clearRect(0, 0, W, H);

      // Smooth move toward the active section's place
      var key = currentKeyframe();
      var ease = Math.min(1, dt * 2.6);
      view.x += (key.x - view.x) * ease;
      view.y += (key.y - view.y) * ease;
      view.s += (key.s - view.s) * ease;
      view.a += (key.a - view.a) * ease;

      // Tilt toward pointer
      var tX = pointer.active ? pointer.ny * 0.75 : 0;
      var tY = pointer.active ? pointer.nx * 1.1 : 0;
      tiltX += (tX - tiltX) * Math.min(1, dt * 4);
      tiltY += (tY - tiltY) * Math.min(1, dt * 4);
      if (!reduceMotion) yaw += dt * 0.28;

      var narrow = W < 760;
      var cx = W * view.x + (pointer.active ? -pointer.nx * 10 : 0);
      var cy = H * view.y + (pointer.active ? -pointer.ny * 10 : 0);
      var baseR = narrow ? Math.min(W * 0.30, H * 0.24) : Math.min(W * 0.16, H * 0.33);
      var R = Math.max(40, baseR * view.s);

      var yawNow = yaw + tiltY;
      var pitch = tiltX * 0.7;
      var cosY = Math.cos(yawNow), sinY = Math.sin(yawNow);
      var cosP = Math.cos(pitch), sinP = Math.sin(pitch);

      var fov = 560;
      var t = nowMs / 1000;
      var alphaAll = view.a;
      var projected = new Array(pts.length);

      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var rad = 1;

        // Shockwave after a click
        if (p.amp > 0.001) {
          var age = t - burstT;
          var wave = p.amp * Math.exp(-age * 2.6) * Math.cos(age * 11);
          rad += wave;
          if (Math.abs(wave) < 0.002 && age > 1.5) p.amp = 0;
        }
        // gentle breathing
        rad += Math.sin(t * 0.9 + p.seed) * 0.015;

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

      // Lines first (behind dots)
      ctx.lineWidth = 1;
      for (var l = 0; l < links.length; l++) {
        var a = projected[links[l][0]];
        var b = projected[links[l][1]];
        var depth = (a.z + b.z) * 0.5;
        var alpha = (0.16 - depth * 0.09) * alphaAll;
        if (alpha < 0.02) continue;
        ctx.strokeStyle = "rgba(" + INK + ", " + alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Dots
      for (var d = 0; d < pts.length; d++) {
        var q = projected[d];
        var front = (q.z + 1) / 2;
        var r = (1.3 + front * 2.3) * q.scale;

        // highlight dots near the pointer
        var near = 0;
        if (pointer.active) {
          var dx = q.x - pointer.x;
          var dy = q.y - pointer.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          near = Math.max(0, 1 - dist / 120);
          r += near * 2.4;
        }

        var ring = pts[d].ring;
        var color = INK;
        if (ring === 2) color = ACCENT;
        else if (ring === 0 || ring === 4) color = GREEN;

        var op = (0.25 + front * 0.65 + near * 0.3) * alphaAll;
        if (op > 1) op = 1;
        ctx.fillStyle = "rgba(" + color + ", " + op.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(q.x, q.y, r, 0, Math.PI * 2);
        ctx.fill();

        if (near > 0.35 && alphaAll > 0.3) {
          ctx.strokeStyle = "rgba(" + ACCENT + ", " + (near * 0.45 * alphaAll).toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(q.x, q.y, r + 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Orbiting satellites with faint trails
      for (var s = 0; s < satellites.length; s++) {
        var sat = satellites[s];
        if (!reduceMotion) sat.angle += dt * sat.speed;
        for (var tr = 6; tr >= 0; tr--) {
          var ang = sat.angle - tr * 0.09;
          var sx = Math.cos(ang) * sat.radius;
          var sz = Math.sin(ang) * sat.radius;
          var sy = Math.sin(ang * 1.6 + s) * sat.tilt * 0.55;
          var xr = sx * Math.cos(yawNow * 0.6) - sz * Math.sin(yawNow * 0.6);
          var zr = sx * Math.sin(yawNow * 0.6) + sz * Math.cos(yawNow * 0.6);
          var sc = fov / (fov + zr * R);
          var px = cx + xr * R * sc;
          var py = cy + (sy * cosP - zr * sinP * 0.4) * R * sc;
          var size = sat.size * sc * (1 - tr * 0.12);
          var a2 = (tr === 0 ? 0.85 : 0.16 - tr * 0.022) * (0.55 + (zr + 1) * 0.25) * alphaAll;
          if (a2 <= 0) continue;
          ctx.fillStyle = "rgba(" + sat.color + ", " + a2.toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(px, py, Math.max(size, 0.6), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // soft shadow beneath
      ctx.fillStyle = "rgba(" + INK + ", " + (0.06 * alphaAll).toFixed(3) + ")";
      ctx.beginPath();
      ctx.ellipse(cx, cy + R * 1.28, R * 0.72, R * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
    }

  }
  function frame(nowMs) {
    draw(nowMs);
    requestAnimationFrame(frame);
  }
  started = true;
  frame(performance.now());
})();
