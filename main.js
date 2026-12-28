(function () {
  "use strict";

  // Footer year
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Live IST clock
  var clockEl = document.getElementById("clock");
  function updateClock() {
    if (!clockEl) return;
    var now = new Date();
    var ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60000);
    var p = function (n) { return n < 10 ? "0" + n : "" + n; };
    clockEl.textContent = p(ist.getHours()) + ":" + p(ist.getMinutes()) + ":" + p(ist.getSeconds()) + " IST";
  }
  updateClock();
  setInterval(updateClock, 1000);

  // Copy email button
  var copyBtn = document.getElementById("copyEmail");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var mail = copyBtn.getAttribute("data-mail") || "";
      var done = function () {
        var old = copyBtn.textContent;
        copyBtn.textContent = "Copied!";
        setTimeout(function () { copyBtn.textContent = old; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(mail).then(done, done);
      } else {
        done();
      }
    });
  }

  // Subtle 3D tilt on project cards (desktop pointer devices)
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".tilt").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--ry", ((px - 0.5) * 6).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((0.5 - py) * 5).toFixed(2) + "deg");
      });
      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--ry", "0deg");
        card.style.setProperty("--rx", "0deg");
      });
    });
  }

  // Dedicated interactive 3D wireframe sculpture
  var canvas = document.getElementById("canvas3d");
  var stage = document.getElementById("stage");
  var statsEl = document.getElementById("stageStats");
  if (!canvas || !canvas.getContext || !stage) return;

  var ctx = canvas.getContext("2d");
  var W = 0, H = 0, DPR = 1;
  var yaw = 0.4, pitch = 0.32;
  var velY = 0.0045, velX = 0;
  var dragging = false, lastX = 0, lastY = 0;
  var verts = [], edges = [];
  var shapeName = "sphere";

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

  function buildSphere() {
    verts = []; edges = [];
    var rings = 10, segs = 16;
    for (var i = 1; i < rings; i++) {
      var phi = (Math.PI * i) / rings;
      for (var j = 0; j < segs; j++) {
        var theta = (Math.PI * 2 * j) / segs;
        verts.push([
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        ]);
      }
    }
    for (var r = 0; r < rings - 1; r++) {
      for (var s = 0; s < segs; s++) {
        var a = r * segs + s;
        var b = r * segs + ((s + 1) % segs);
        edges.push([a, b]);
        if (r < rings - 2) edges.push([a, (r + 1) * segs + s]);
      }
    }
  }

  function buildTorus() {
    verts = []; edges = [];
    var maj = 18, min = 12, R = 0.72, r = 0.32;
    for (var i = 0; i < maj; i++) {
      var u = (Math.PI * 2 * i) / maj;
      for (var j = 0; j < min; j++) {
        var v = (Math.PI * 2 * j) / min;
        verts.push([
          (R + r * Math.cos(v)) * Math.cos(u),
          r * Math.sin(v),
          (R + r * Math.cos(v)) * Math.sin(u)
        ]);
      }
    }
    for (var a = 0; a < maj; a++) {
      for (var b = 0; b < min; b++) {
        var cur = a * min + b;
        edges.push([cur, a * min + ((b + 1) % min)]);
        edges.push([cur, ((a + 1) % maj) * min + b]);
      }
    }
  }

  function buildCrystal() {
    verts = [
      [0, 1.05, 0], [0, -1.05, 0]
    ];
    edges = [];
    var rings = [
      { y: 0.42, rad: 0.72, off: 0 },
      { y: -0.42, rad: 0.72, off: Math.PI / 6 }
    ];
    rings.forEach(function (rg) {
      for (var i = 0; i < 6; i++) {
        var a = rg.off + (Math.PI * 2 * i) / 6;
        verts.push([Math.cos(a) * rg.rad, rg.y, Math.sin(a) * rg.rad]);
      }
    });
    for (var k = 0; k < 6; k++) {
      var top = 2 + k;
      var bot = 8 + k;
      edges.push([0, top], [top, 2 + ((k + 1) % 6)]);
      edges.push([1, bot], [bot, 8 + ((k + 1) % 6)]);
      edges.push([top, bot], [top, 8 + ((k + 5) % 6)]);
    }
  }

  function setShape(name) {
    shapeName = name;
    if (name === "torus") buildTorus();
    else if (name === "crystal") buildCrystal();
    else buildSphere();
    if (statsEl) statsEl.textContent = verts.length + "V · " + edges.length + "E";
  }
  setShape("sphere");

  document.querySelectorAll(".mode-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".mode-btn").forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      setShape(btn.getAttribute("data-shape"));
    });
  });

  stage.addEventListener("pointerdown", function (e) {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    var dx = e.clientX - lastX;
    var dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    yaw += dx * 0.008;
    pitch += dy * 0.008;
    velY = dx * 0.0005;
    velX = dy * 0.0005;
  });
  stage.addEventListener("pointerup", function () { dragging = false; });
  stage.addEventListener("pointercancel", function () { dragging = false; });

  function project(v, scale, cx, cy, cosY, sinY, cosX, sinX) {
    var x = v[0] * cosY - v[2] * sinY;
    var z = v[0] * sinY + v[2] * cosY;
    var y = v[1] * cosX - z * sinX;
    var z2 = v[1] * sinX + z * cosX;
    var fov = 3.2;
    var persp = fov / (fov + z2);
    return { x: cx + x * scale * persp, y: cy + y * scale * persp, z: z2, s: persp };
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    if (!dragging && !reduceMotion) {
      yaw += velY + 0.0032;
      pitch += velX;
      velY *= 0.96;
      velX *= 0.94;
    }

    var cx = W / 2, cy = H / 2;
    var scale = Math.min(W, H) * 0.34;
    var cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    var cosX = Math.cos(pitch), sinX = Math.sin(pitch);

    var pts = verts.map(function (v) { return project(v, scale, cx, cy, cosY, sinY, cosX, sinX); });

    // Edges
    ctx.lineWidth = 1.1;
    for (var i = 0; i < edges.length; i++) {
      var a = pts[edges[i][0]];
      var b = pts[edges[i][1]];
      var depth = (a.z + b.z) * 0.5;
      var alpha = Math.max(0.08, Math.min(0.68, 0.36 - depth * 0.24));
      ctx.strokeStyle = shapeName === "crystal"
        ? "rgba(255, 107, 53, " + alpha.toFixed(3) + ")"
        : "rgba(235, 238, 245, " + alpha.toFixed(3) + ")";
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Nodes
    for (var j = 0; j < pts.length; j++) {
      var p = pts[j];
      var a2 = Math.max(0.18, Math.min(0.95, 0.56 - p.z * 0.32));
      var isAccent = j % 7 === 0;
      ctx.fillStyle = isAccent
        ? "rgba(255, 107, 53, " + a2.toFixed(3) + ")"
        : "rgba(45, 212, 191, " + (a2 * 0.75).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(p.x, p.y, (isAccent ? 2.6 : 1.7) * p.s, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(render);
  }
  render();
})();
