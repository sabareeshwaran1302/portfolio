/* Small bits of life: clock, reveal on scroll, copy button,
   and a hand-built 3D scene that lives behind the whole page.
   A wireframe sphere with linked nodes, orbiting bodies with rings,
   drifting dust in depth, and ripples on click. It follows the
   pointer, spins as you scroll, and reacts when you click. */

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

  // ---------- 3D scene, fixed behind the whole page ----------
  var canvas = document.getElementById("scene");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");

  var W = 0, H = 0, DPR = 1;
  var pts = [];
  var links = [];
  var satellites = [];
  var dust = [];
  var ripples = [];

  var INK = "23, 20, 15";
  var ACCENT = "200, 67, 31";
  var GREEN = "30, 77, 62";

  function buildSphere() {
    pts = [];
    links = [];
    var lats = [-66, -44, -22, 0, 22, 44, 66];
    var count = 30;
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
          seed: Math.random() * Math.PI * 2,
          pulse: Math.random() * Math.PI * 2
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
      { radius: 1.72, speed: 0.31, tilt: -0.85, angle: 2.1, size: 3.6, color: GREEN },
      { radius: 1.98, speed: 0.24, tilt: 1.15, angle: 4.0, size: 3.2, color: INK },
      { radius: 2.28, speed: 0.18, tilt: -0.35, angle: 5.2, size: 2.8, color: ACCENT }
    ];
    for (var i = 0; i < cfg.length; i++) {
      satellites.push({
        radius: cfg[i].radius,
        speed: cfg[i].speed,
        tilt: cfg[i].tilt,
        angle: cfg[i].angle,
        size: cfg[i].size,
        color: cfg[i].color,
        wob: Math.random() * Math.PI * 2
      });
    }
  }

  function buildDust() {
    dust = [];
    for (var i = 0; i < 90; i++) {
      dust.push({
        x: (Math.random() - 0.5) * 5.2,
        y: (Math.random() - 0.5) * 4.2,
        z: (Math.random() - 0.5) * 4.0,
        vx: (Math.random() - 0.5) * 0.10,
        vy: (Math.random() - 0.5) * 0.10 - 0.02,
        size: 0.8 + Math.random() * 1.8,
        tone: Math.random() < 0.16 ? ACCENT : (Math.random() < 0.3 ? GREEN : INK),
        tw: Math.random() * Math.PI * 2
      });
    }
  }

  buildSphere();
  buildSatellites();
  buildDust();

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
    top:     { x: 0.76, y: 0.50, s: 1.00, a: 1.00 },
    about:   { x: 0.86, y: 0.50, s: 0.86, a: 0.55 },
    work:    { x: 0.90, y: 0.28, s: 0.78, a: 0.46 },
    marks:   { x: 0.87, y: 0.50, s: 0.86, a: 0.58 },
    contact: { x: 0.50, y: 0.50, s: 1.38, a: 0.36 }
  };
  var MOBILE = {
    top:     { x: 0.50, y: 0.80, s: 0.86, a: 0.66 },
    about:   { x: 0.50, y: 0.50, s: 0.88, a: 0.38 },
    work:    { x: 0.50, y: 0.50, s: 0.88, a: 0.38 },
    marks:   { x: 0.50, y: 0.50, s: 0.88, a: 0.40 },
    contact: { x: 0.50, y: 0.50, s: 1.05, a: 0.34 }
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

  // Click burst: nodes shake and rings spread from the pointer
  function burst(px, py) {
    var bx = typeof px === "number" ? px : (pointer.active ? pointer.x : W / 2);
    var by = typeof py === "number" ? py : (pointer.active ? pointer.y : H / 2);
    var now = performance.now() / 1000;
    for (var i = 0; i < pts.length; i++) {
      pts[i].amp = 0.10 + Math.random() * 0.24;
    }
    ripples.push({ x: bx, y: by, t0: now });
    for (var d = 0; d < dust.length; d++) {
      var dx = dust[d].x * 180 + W / 2 - bx;
      if (Math.abs(dx) < 320) {
        dust[d].vx += (Math.random() - 0.5) * 0.4;
        dust[d].vy += (Math.random() - 0.5) * 0.4 - 0.15;
      }
    }
  }

  function draw(nowMs) {
    var dt = Math.min((nowMs - last) / 1000, 0.05);
    last = nowMs;

    if (W > 0 && H > 0) {
      ctx.clearRect(0, 0, W, H);

      // Scroll spin: the sphere turns as the page moves
      var scrollNow = window.scrollY;
      var scrollDiff = scrollNow - lastScroll;
      lastScroll = scrollNow;
      if (!reduceMotion) {
        yaw += dt * 0.30 + scrollDiff * 0.0011;
      }

      // Smooth move toward the active section's place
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

      var t = nowMs / 1000;
      var yawNow = yaw + tiltY;
      var pitch = tiltX * 0.7 + Math.sin(t * 0.35) * 0.05;
      var cosY = Math.cos(yawNow), sinY = Math.sin(yawNow);
      var cosP = Math.cos(pitch), sinP = Math.sin(pitch);

      var fov = 560;
      var alphaAll = view.a;

      // ---- Drifting dust in depth, with parallax from pointer ----
      for (var u = 0; u < dust.length; u++) {
        var m = dust[u];
        if (!reduceMotion) {
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          if (m.x > 2.7) m.x = -2.7;
          if (m.x < -2.7) m.x = 2.7;
          if (m.y > 2.2) m.y = -2.2;
          if (m.y < -2.2) m.y = 2.2;
          m.vx *= (1 - dt * 0.6);
          m.vy = m.vy * (1 - dt * 0.6) - dt * 0.004;
        }
        var parX = pointer.active ? -pointer.nx * 0.10 : 0;
        var parY = pointer.active ? -pointer.ny * 0.10 : 0;
        var dxw = m.x + parX;
        var dyw = m.y + parY;
        var dz = m.z;
        var rx = dxw * cosY * 0.5 - dz * sinY * 0.5;
        var rz2 = dxw * sinY * 0.5 + dz * cosY * 0.5;
        var scd = fov / (fov + rz2 * R * 1.4);
        if (scd <= 0.15) continue;
        var dxp = cx + rx * R * 1.7 * scd;
        var dyp = cy + (dyw * cosP - rz2 * sinP * 0.4) * R * 1.7 * scd;
        var ddepth = (rz2 + 2.0) / 4.0;
        if (ddepth < 0) ddepth = 0;
        if (ddepth > 1) ddepth = 1;
        var twinkle = 0.65 + 0.35 * Math.sin(t * 1.6 + m.tw);
        var dop = (0.06 + (1 - ddepth) * 0.28) * twinkle * alphaAll;
        if (dop <= 0.01) continue;
        var dsize = m.size * scd * (0.6 + (1 - ddepth) * 0.8);
        ctx.fillStyle = "rgba(" + m.tone + ", " + dop.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(dxp, dyp, Math.max(dsize, 0.5), 0, Math.PI * 2);
        ctx.fill();
      }

      // ---- Orbit rings for the satellites ----
      for (var or = 0; or < satellites.length; or++) {
        var os = satellites[or];
        var segs = 56;
        ctx.strokeStyle = "rgba(" + os.color + ", " + (0.11 * alphaAll).toFixed(3) + ")";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (var sg = 0; sg <= segs; sg++) {
          var oa = (sg / segs) * Math.PI * 2;
          var ox = Math.cos(oa) * os.radius;
          var oz = Math.sin(oa) * os.radius;
          var oy = Math.sin(oa + os.wob) * 0;
          // tilt around X axis, then spin with yaw
          var ty = oy * Math.cos(os.tilt) - oz * Math.sin(os.tilt);
          var tz = oy * Math.sin(os.tilt) + oz * Math.cos(os.tilt);
          var rxx = ox * cosY - tz * sinY;
          var rzz = ox * sinY + tz * cosY;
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

      // ---- Project sphere nodes ----
      var projected = new Array(pts.length);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var rad = 1;

        // Shockwave after a click
        if (p.amp > 0.001) {
          var age = t - (ripples.length ? ripples[ripples.length - 1].t0 : t);
          var wave = p.amp * Math.exp(-age * 2.6) * Math.cos(age * 11);
          rad += wave;
          if (Math.abs(wave) < 0.002 && age > 1.5) p.amp = 0;
        }
        // gentle breathing + slow pulse
        rad += Math.sin(t * 0.9 + p.seed) * 0.018;
        rad += Math.max(0, Math.sin(t * 1.4 + p.pulse)) * 0.012;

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

      // Push nodes away from the pointer so it feels solid
      if (pointer.active) {
        for (var rp = 0; rp < projected.length; rp++) {
          var q0 = projected[rp];
          var ddx = q0.x - pointer.x;
          var ddy = q0.y - pointer.y;
          var d2 = ddx * ddx + ddy * ddy;
          var reach = 150;
          if (d2 < reach * reach && d2 > 0.01) {
            var dist0 = Math.sqrt(d2);
            var push = (1 - dist0 / reach);
            q0.x += (ddx / dist0) * push * push * 22;
            q0.y += (ddy / dist0) * push * push * 22;
          }
        }
      }

      // ---- Click ripple rings (screen space) ----
      for (var rr = ripples.length - 1; rr >= 0; rr--) {
        var rip = ripples[rr];
        var rage = t - rip.t0;
        if (rage > 1.3) { ripples.splice(rr, 1); continue; }
        for (var kR = 0; kR < 2; kR++) {
          var rAge = rage - kR * 0.14;
          if (rAge <= 0) continue;
          var rRad = 12 + rAge * 260 * (1 - kR * 0.25);
          var rOp = Math.max(0, 1 - rAge / 1.1) * 0.42 * alphaAll;
          ctx.strokeStyle = "rgba(" + ACCENT + ", " + rOp.toFixed(3) + ")";
          ctx.lineWidth = 1.6 - kR * 0.6;
          ctx.beginPath();
          ctx.arc(rip.x, rip.y, rRad, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // ---- Lines first (behind dots) ----
      ctx.lineWidth = 1;
      for (var l = 0; l < links.length; l++) {
        var a = projected[links[l][0]];
        var b = projected[links[l][1]];
        var depth = (a.z + b.z) * 0.5;
        var alpha = (0.18 - depth * 0.10) * alphaAll;
        if (alpha < 0.02) continue;
        ctx.strokeStyle = "rgba(" + INK + ", " + alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // ---- Lines from the pointer to nearby nodes ----
      if (pointer.active) {
        for (var pl = 0; pl < projected.length; pl++) {
          var qp = projected[pl];
          var lx = qp.x - pointer.x;
          var ly = qp.y - pointer.y;
          var ld = Math.sqrt(lx * lx + ly * ly);
          if (ld < 170) {
            var la = (1 - ld / 170) * 0.42 * alphaAll;
            ctx.strokeStyle = "rgba(" + ACCENT + ", " + la.toFixed(3) + ")";
            ctx.beginPath();
            ctx.moveTo(pointer.x, pointer.y);
            ctx.lineTo(qp.x, qp.y);
            ctx.stroke();
          }
        }
      }

      // ---- Dots ----
      for (var d = 0; d < projected.length; d++) {
        var q = projected[d];
        var front = (q.z + 1) / 2;
        var r = (1.3 + front * 2.4) * q.scale;

        // highlight dots near the pointer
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

        var op = (0.26 + front * 0.66 + near * 0.3) * alphaAll;
        if (op > 1) op = 1;
        ctx.fillStyle = "rgba(" + color + ", " + op.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(q.x, q.y, r, 0, Math.PI * 2);
        ctx.fill();

        if (near > 0.35 && alphaAll > 0.3) {
          ctx.strokeStyle = "rgba(" + ACCENT + ", " + (near * 0.5 * alphaAll).toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(q.x, q.y, r + 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // ---- Orbiting satellites with faint trails ----
      for (var s = 0; s < satellites.length; s++) {
        var sat = satellites[s];
        if (!reduceMotion) sat.angle += dt * sat.speed;
        for (var tr = 7; tr >= 0; tr--) {
          var ang = sat.angle - tr * 0.075;
          var sx = Math.cos(ang) * sat.radius;
          var sz = Math.sin(ang) * sat.radius;
          var sy0 = 0;
          var ty2 = sy0 * Math.cos(sat.tilt) - sz * Math.sin(sat.tilt);
          var tz2 = sy0 * Math.sin(sat.tilt) + sz * Math.cos(sat.tilt);
          var xr = sx * Math.cos(yawNow * 0.6) - tz2 * Math.sin(yawNow * 0.6);
          var zr = sx * Math.sin(yawNow * 0.6) + tz2 * Math.cos(yawNow * 0.6);
          var yr = ty2 * cosP - zr * sinP;
          var zrr = ty2 * sinP + zr * cosP;
          var sc = fov / (fov + zrr * R);
          var px = cx + xr * R * sc;
          var py = cy + yr * R * sc;
          var size = sat.size * sc * (1 - tr * 0.11);
          var a2 = (tr === 0 ? 0.9 : 0.18 - tr * 0.022) * (0.55 + (zrr + 1) * 0.25) * alphaAll;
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
