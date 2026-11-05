/* Small bits of life: clock, reveal on scroll,
   and a hand-built 3D dot sphere that follows the pointer. */

(function () {
  "use strict";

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

  // ---------- 3D dot sphere ----------
  var canvas = document.getElementById("scene");
  var hero = document.querySelector(".hero");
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
    // latitude rings
    for (var li2 = 0; li2 < lats.length; li2++) {
      for (var j2 = 0; j2 < count; j2++) {
        links.push([li2 * count + j2, li2 * count + ((j2 + 1) % count)]);
      }
    }
    // longitude lines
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

  function resize() {
    var rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    DPR = window.devicePixelRatio || 1;
    W = rect.width;
    H = rect.height;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

})();
