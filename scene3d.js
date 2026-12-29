/* ============================================================
   Signal Field — raw WebGL particle + lattice engine.
   Morphs between 4 shapes as the page scrolls.
   No libraries: custom GLSL, additive glow, pointer force field.
   ============================================================ */
(function () {
  "use strict";

  var canvas = document.getElementById("bgCanvas");
  if (!canvas) return;

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function currentTheme() { return document.documentElement.getAttribute("data-theme") || "dark"; }

  var gl = null;
  try {
    gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false }) ||
         canvas.getContext("experimental-webgl", { alpha: true, antialias: true, premultipliedAlpha: false });
  } catch (e) { gl = null; }

  if (!gl) {
    document.documentElement.classList.add("no-webgl");
    return;
  }

  // ---------- Shapes: sphere, torus, cube, octahedron ----------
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

  // ---------- Shaders ----------
  var VERT = [
    "attribute vec3 aP0;",
    "attribute vec3 aP1;",
    "attribute vec3 aP2;",
    "attribute vec3 aP3;",
    "attribute vec2 aMeta;",
    "uniform vec4 uW;",
    "uniform float uTime, uSize, uDpr, uScale, uPulse, uPointerZ;",
    "uniform vec2 uRes, uCenter, uYawPitch, uPointer;",
    "varying float vDepth;",
    "varying float vSeed;",
    "void main() {",
    "  vec3 p = aP0 * uW.x + aP1 * uW.y + aP2 * uW.z + aP3 * uW.w;",
    "  float seed = aMeta.y;",
    "  float t = uTime;",
    // organic per-point flow, coherent in shape space
    "  p += 0.048 * vec3(",
    "    sin(t * 0.8 + seed * 6.283 + p.y * 2.4),",
    "    cos(t * 1.05 + seed * 4.1 + p.z * 2.6),",
    "    sin(t * 0.65 + seed * 5.3 + p.x * 2.4));",
    // click shockwave: radial push with orbiting ripple
    "  float n = length(p) + 0.0001;",
    "  p += (p / n) * uPulse * (0.28 + 0.28 * sin(seed * 6.283 + t * 4.0));",
    // pointer force field: repels points near the cursor
    "  vec2 d = p.xy - uPointer;",
    "  float dl = length(d) + 0.0001;",
    "  float rep = smoothstep(0.62, 0.0, dl) * uPointerZ;",
    "  p.xy += (d / dl) * rep * 0.42;",
    "  p.z += rep * 0.22 * sin(seed * 6.283 + t * 2.0);",
    // camera: yaw then pitch
    "  float cy = cos(uYawPitch.x), sy = sin(uYawPitch.x);",
    "  p = vec3(p.x * cy - p.z * sy, p.y, p.x * sy + p.z * cy);",
    "  float cp = cos(uYawPitch.y), sp = sin(uYawPitch.y);",
    "  p = vec3(p.x, p.y * cp - p.z * sp, p.y * sp + p.z * cp);",
    // perspective projection to pixels, then clip space
    "  float persp = 3.4 / (3.4 + p.z + 2.8);",
    "  vDepth = clamp((persp - 0.45) / 0.24, 0.0, 1.0);",
    "  vSeed = seed;",
    "  vec2 px = uCenter + vec2(p.x, -p.y) * uScale * persp;",
    "  vec2 clip = vec2(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0);",
    "  gl_Position = vec4(clip, 0.0, 1.0);",
    "  gl_PointSize = uSize * aMeta.x * (0.4 + vDepth * 0.9) * uDpr;",
    "}"
  ].join("\n");

  var FRAG_DOT = [
    "precision mediump float;",
    "uniform vec3 uColorA, uColorB;",
    "uniform float uOpacity;",
    "varying float vDepth;",
    "varying float vSeed;",
    "void main() {",
    "  vec2 c = gl_PointCoord - 0.5;",
    "  float r = length(c);",
    "  float a = smoothstep(0.5, 0.02, r);",
    "  a = a * a;",
    "  vec3 col = mix(uColorA, uColorB, clamp(vSeed * 0.65 + (1.0 - vDepth) * 0.45, 0.0, 1.0));",
    "  gl_FragColor = vec4(col, a * uOpacity * (0.18 + vDepth * 0.82));",
    "}"
  ].join("\n");

  var FRAG_LINE = [
    "precision mediump float;",
    "uniform vec3 uColorA, uColorB;",
    "uniform float uOpacity;",
    "varying float vDepth;",
    "varying float vSeed;",
    "void main() {",
    "  vec3 col = mix(uColorA, uColorB, clamp(vSeed * 0.4, 0.0, 1.0));",
    "  gl_FragColor = vec4(col, uOpacity * (0.05 + vDepth * 0.55));",
    "}"
  ].join("\n");

  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error("Shader error: " + gl.getShaderInfoLog(sh));
    }
    return sh;
  }
  function link(fragSrc) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fragSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error("Link error: " + gl.getProgramInfoLog(p));
    }
    return p;
  }

  var progDot = null, progLine = null;
  try {
    progDot = link(FRAG_DOT);
    progLine = link(FRAG_LINE);
  } catch (err) {
    document.documentElement.classList.add("no-webgl");
    return;
  }

  function makeUniforms(prog) {
    return {
      uW: gl.getUniformLocation(prog, "uW"),
      uTime: gl.getUniformLocation(prog, "uTime"),
      uSize: gl.getUniformLocation(prog, "uSize"),
      uDpr: gl.getUniformLocation(prog, "uDpr"),
      uScale: gl.getUniformLocation(prog, "uScale"),
      uPulse: gl.getUniformLocation(prog, "uPulse"),
      uPointerZ: gl.getUniformLocation(prog, "uPointerZ"),
      uRes: gl.getUniformLocation(prog, "uRes"),
      uCenter: gl.getUniformLocation(prog, "uCenter"),
      uYawPitch: gl.getUniformLocation(prog, "uYawPitch"),
      uPointer: gl.getUniformLocation(prog, "uPointer"),
      uColorA: gl.getUniformLocation(prog, "uColorA"),
      uColorB: gl.getUniformLocation(prog, "uColorB"),
      uOpacity: gl.getUniformLocation(prog, "uOpacity"),
      aP0: gl.getAttribLocation(prog, "aP0"),
      aP1: gl.getAttribLocation(prog, "aP1"),
      aP2: gl.getAttribLocation(prog, "aP2"),
      aP3: gl.getAttribLocation(prog, "aP3"),
      aMeta: gl.getAttribLocation(prog, "aMeta")
    };
  }
  var UD = makeUniforms(progDot);
  var UL = makeUniforms(progLine);

  // ---------- Geometry (interleaved: P0 P1 P2 P3 meta = 14 floats) ----------
  var STRIDE = 14 * 4;
  function pushVertex(arr, u, v, size, seed) {
    for (var s = 0; s < 4; s++) {
      var p = SHAPES[s](u, v);
      arr.push(p[0], p[1], p[2]);
    }
    arr.push(size, seed);
  }

  // Dense particle cloud
  var DOT_COUNT = 15000;
  var dotData = [];
  for (var i = 0; i < DOT_COUNT; i++) {
    // low-discrepancy spread + jitter, coherent across shapes
    var u = ((i * 0.61803398875) % 1 + 1) % 1;
    var v = ((i * 0.75487766625) % 1 + 1) % 1;
    if (i % 3 === 0) { u = Math.random(); v = Math.random(); }
    var size = 1.0 + Math.random() * 2.2;
    if (i % 11 === 0) size = 3.0 + Math.random() * 2.2; // sparse bright nodes
    pushVertex(dotData, u, v, size, Math.random());
  }

  // Wire lattice
  var NU = 20, NV = 32;
  var lineData = [];
  function pushLine(u1, v1, u2, v2, seed) {
    pushVertex(lineData, u1, v1, 1.0, seed);
    pushVertex(lineData, u2, v2, 1.0, seed);
  }
  var gi, gj;
  for (gj = 0; gj <= NV; gj += 2) {
    for (gi = 0; gi < NU; gi++) pushLine(gi / NU, gj / NV, (gi + 1) / NU, gj / NV, 0.2);
  }
  for (gi = 0; gi <= NU; gi += 2) {
    for (gj = 0; gj < NV; gj++) pushLine(gi / NU, gj / NV, gi / NU, (gj + 1) / NV, 0.7);
  }

  var dotBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, dotBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dotData), gl.STATIC_DRAW);
  var dotVertices = dotData.length / 14;

  var lineBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lineData), gl.STATIC_DRAW);
  var lineVertices = lineData.length / 14;

  function bindAttribs(U) {
    var offs = [[U.aP0, 0], [U.aP1, 3], [U.aP2, 6], [U.aP3, 9]];
    for (var k = 0; k < 4; k++) {
      if (offs[k][0] >= 0) {
        gl.enableVertexAttribArray(offs[k][0]);
        gl.vertexAttribPointer(offs[k][0], 3, gl.FLOAT, false, STRIDE, offs[k][1] * 4);
      }
    }
    if (U.aMeta >= 0) {
      gl.enableVertexAttribArray(U.aMeta);
      gl.vertexAttribPointer(U.aMeta, 2, gl.FLOAT, false, STRIDE, 12 * 4);
    }
  }
  function unbindAttribs(U) {
    var list = [U.aP0, U.aP1, U.aP2, U.aP3, U.aMeta];
    for (var k = 0; k < list.length; k++) if (list[k] >= 0) gl.disableVertexAttribArray(list[k]);
  }

  // ---------- Viewport ----------
  var W = 1, H = 1, DPR = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(W * DPR));
    canvas.height = Math.max(1, Math.floor(H * DPR));
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  resize();
  window.addEventListener("resize", resize);

  // ---------- State ----------
  var targetW = [1, 0, 0, 0];
  var curW = [1, 0, 0, 0];
  var yaw = 0, pitch = 0.26, targetYaw = 0, targetPitch = 0.26;
  var pointerWorld = [10, 10], pointerStrength = 0, pointerTarget = 0;
  var pulse = 0;

  function fieldCenter() {
    if (W > 1024) return [W * 0.71, H * 0.47];
    return [W * 0.5, H * 0.40];
  }
  function fieldScale() {
    return Math.max(120, Math.min(Math.min(W, H) * 0.27, 300));
  }

  // Active section -> target shape
  var SECTION_IDS = ["hero", "about", "projects", "lab", "opensource", "academics", "contact"];
  var sections = SECTION_IDS.map(function (id) { return document.getElementById(id); });
  var activeSection = "hero";
  function pickSection() {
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
      var idx = SECTION_SHAPE[current] !== undefined ? SECTION_SHAPE[current] : 0;
      targetW = [0, 0, 0, 0];
      targetW[idx] = 1;
    }
  }
  window.addEventListener("scroll", pickSection, { passive: true });
  pickSection();

  if (finePointer) {
    window.addEventListener("pointermove", function (e) {
      var nx = e.clientX / W - 0.5;
      var ny = e.clientY / H - 0.5;
      targetYaw = nx * 0.75;
      targetPitch = 0.26 + ny * 0.36;
      var c = fieldCenter();
      var s = fieldScale();
      pointerWorld = [(e.clientX - c[0]) / s, -(e.clientY - c[1]) / s];
      pointerTarget = 1;
    }, { passive: true });
    window.addEventListener("pointerleave", function () { pointerTarget = 0; });
  }

  // Click shockwave
  var heroEl = document.getElementById("hero");
  if (heroEl) {
    heroEl.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest("button,a")) return;
      pulse = 1;
    });
  }

  // ---------- Draw ----------
  function drawScene(program, U, buffer, vertices, mode, opacity, size, light) {
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    bindAttribs(U);
    var c = fieldCenter();
    var s = fieldScale();
    var colA = light ? [0.26, 0.40, 0.02] : [0.79, 1.0, 0.23];
    var colB = light ? [0.04, 0.47, 0.54] : [0.33, 0.88, 1.0];

    gl.uniform4f(U.uW, curW[0], curW[1], curW[2], curW[3]);
    gl.uniform1f(U.uTime, (performance.now() - tStart) * 0.001);
    gl.uniform1f(U.uSize, size);
    gl.uniform1f(U.uDpr, DPR);
    gl.uniform1f(U.uScale, s);
    gl.uniform1f(U.uPulse, pulse);
    gl.uniform1f(U.uPointerZ, pointerStrength);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform2f(U.uCenter, c[0] * DPR, c[1] * DPR);
    gl.uniform2f(U.uYawPitch, yaw, pitch);
    gl.uniform2f(U.uPointer, pointerWorld[0], pointerWorld[1]);
    gl.uniform1f(U.uOpacity, opacity);
    gl.uniform3f(U.uColorA, colA[0], colA[1], colA[2]);
    gl.uniform3f(U.uColorB, colB[0], colB[1], colB[2]);

    gl.drawArrays(mode, 0, vertices);
    unbindAttribs(U);
  }

  // ---------- Render loop ----------
  var tStart = performance.now();
  var lastT = tStart;

  function frame(now) {
    var dt = Math.min((now - lastT) * 0.001, 0.05);
    lastT = now;
    var tSec = (now - tStart) * 0.001;

    // morph weights ease toward target shape
    var k = Math.min(1, dt * 3.4);
    for (var i = 0; i < 4; i++) curW[i] += (targetW[i] - curW[i]) * k;
    var sum = curW[0] + curW[1] + curW[2] + curW[3] || 1;
    for (var j = 0; j < 4; j++) curW[j] /= sum;

    // camera orbit + pointer parallax
    var spin = reduceMotion ? 0 : tSec * 0.14;
    var drift = reduceMotion ? 0 : Math.sin(tSec * 0.22) * 0.18;
    yaw += (targetYaw + spin + drift - yaw) * 0.05;
    pitch += (targetPitch - pitch) * 0.05;
    pointerStrength += (pointerTarget - pointerStrength) * Math.min(1, dt * 4);
    if (reduceMotion) pulse = 0;
    else pulse *= Math.pow(0.96, dt * 60);

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    var light = currentTheme() === "light";
    if (light) gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    else gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.enable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);

    drawScene(progDot, UD, dotBuffer, dotVertices, gl.POINTS, light ? 0.85 : 0.72, light ? 2.6 : 2.6, light);
    drawScene(progLine, UL, lineBuffer, lineVertices, gl.LINES, light ? 0.75 : 0.8, 1.0, light);

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
