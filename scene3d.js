/* ============================================================
   Signal Field v2 — raw WebGL morphing sculpture.
   Layers: faceted shaded core (flat-shaded via derivatives),
           glowing wire lattice, orbital rings, 15000 swirling
           particles, floating dust.
   Five shapes morph on scroll: knot, torus, box, octa, sphere.
   No libraries. Custom GLSL only.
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
  if (!gl) { console.error("Scene3D: no gl context"); document.documentElement.classList.add("no-webgl"); return; }

  var derivExt = gl.getExtension("OES_standard_derivatives");

  // ---------- GLSL: shared vertex chunk ----------
  var VCOMMON = [
    "const float PI = 3.14159265;",
    "uniform vec4 uW;",
    "uniform float uW4;",
    "uniform vec3 uCam;",
    "uniform vec2 uPointer;",
    "uniform float uPointerZ;",
    "uniform float uPulse;",
    "uniform float uTime;",
    "uniform float uSpin;",
    "uniform float uScale;",
    "uniform vec2 uCenter, uRes;",

    "vec3 sphereShape(vec2 uv){",
    "  float phi = PI * uv.x;",
    "  float th = 6.2831853 * uv.y;",
    "  return vec3(sin(phi) * cos(th), cos(phi), sin(phi) * sin(th) * 0.92);",
    "}",
    "vec3 torusShape(vec2 uv){",
    "  float a = 6.2831853 * uv.x;",
    "  float b = 6.2831853 * uv.y;",
    "  float R = 0.74, r = 0.30;",
    "  return vec3((R + r * cos(a)) * cos(b), r * sin(a), (R + r * cos(a)) * sin(b));",
    "}",
    "vec3 boxShape(vec2 uv){",
    "  vec3 p = sphereShape(uv);",
    "  float m = max(max(abs(p.x), abs(p.y)), abs(p.z));",
    "  return p / max(m, 0.0001) * 0.80;",
    "}",
    "vec3 octaShape(vec2 uv){",
    "  vec3 p = sphereShape(uv);",
    "  float s = abs(p.x) + abs(p.y) + abs(p.z);",
    "  return p / max(s, 0.0001) * 1.02;",
    "}",
    "vec3 knotCenter(float a){",
    "  return 0.36 * vec3(sin(a) + 2.0 * sin(2.0 * a), cos(a) - 2.0 * cos(2.0 * a), -sin(3.0 * a));",
    "}",
    "vec3 knotShape(vec2 uv){",
    "  float a = 6.2831853 * uv.x;",
    "  float b = 6.2831853 * uv.y;",
    "  vec3 c = knotCenter(a);",
    "  vec3 t = knotCenter(a + 0.02) - knotCenter(a - 0.02);",
    "  t = t / max(length(t), 0.0001);",
    "  vec3 n = normalize(cross(t, vec3(0.0, 0.0, 1.0)));",
    "  vec3 bn = cross(t, n);",
    "  return c + 0.115 * (cos(b) * n + sin(b) * bn);",
    "}",
    "vec3 morphShape(vec2 uv){",
    "  return sphereShape(uv) * uW.x + torusShape(uv) * uW.y + boxShape(uv) * uW.z +",
    "         octaShape(uv) * uW.w + knotShape(uv) * uW4;",
    "}",
    "vec3 camera(vec3 p){",
    "  float cy = cos(uCam.x), sy = sin(uCam.x);",
    "  p = vec3(p.x * cy - p.z * sy, p.y, p.x * sy + p.z * cy);",
    "  float cp = cos(uCam.y), sp = sin(uCam.y);",
    "  p = vec3(p.x, p.y * cp - p.z * sp, p.y * sp + p.z * cp);",
    "  float cr = cos(uCam.z), sr = sin(uCam.z);",
    "  p = vec3(p.x * cr - p.y * sr, p.x * sr + p.y * cr, p.z);",
    "  return p;",
    "}",
    "float perspOf(vec3 pc){ return 3.4 / (3.4 + pc.z + 2.8); }",
    "vec2 toPx(vec3 pc){ return uCenter + vec2(pc.x, -pc.y) * uScale * perspOf(pc); }",
    "vec2 toClip(vec2 px){ return vec2(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0); }"
  ].join("\n");

  // ---------- Points: particles + dust ----------
  var VERT_POINTS = VCOMMON + "\n" + [
    "attribute vec2 aUV;",
    "attribute vec2 aMeta;",
    "uniform float uDust;",
    "uniform float uSize;",
    "uniform float uDpr;",
    "varying float vDepth;",
    "varying float vSeed;",
    "varying float vTwinkle;",
    "void main(){",
    "  float seed = aMeta.y;",
    "  float t = uTime;",
    "  vec3 p;",
    "  if (uDust > 0.5) {",
    "    p = vec3(aUV.x * 2.9, aUV.y * 1.9, fract(seed * 7.13) * 2.8 - 1.4);",
    "    float da = t * 0.035 + seed * 6.2831853;",
    "    float dca = cos(da), dsa = sin(da);",
    "    p = vec3(p.x * dca - p.z * dsa, p.y + sin(t * 0.4 + seed * 20.0) * 0.14, p.x * dsa + p.z * dca);",
    "  } else {",
    "    vec3 base = morphShape(aUV);",
    "    float ang = t * (0.16 + seed * 0.12) + seed * 6.2831853;",
    "    float ca = cos(ang), sa = sin(ang);",
    "    p = vec3(base.x * ca - base.z * sa, base.y, base.x * sa + base.z * ca);",
    "    p *= 1.0 + 0.05 * sin(t * 1.3 + seed * 18.85);",
    "    p += 0.035 * vec3(",
    "      sin(t * 0.9 + seed * 31.0 + p.y * 3.0),",
    "      cos(t * 1.1 + seed * 17.0 + p.z * 3.0),",
    "      sin(t * 0.8 + seed * 23.0 + p.x * 3.0));",
    "    float r = length(p) + 0.0001;",
    "    p += (p / r) * uPulse * (0.22 + 0.22 * sin(seed * 12.56 + t * 5.0));",
    "  }",
    "  float cs = cos(uSpin), ss = sin(uSpin);",
    "  p = vec3(p.x * cs - p.z * ss, p.y, p.x * ss + p.z * cs);",
    "  vec3 pc = camera(p);",
    "  if (uDust < 0.5) {",
    "    vec2 d = pc.xy - uPointer;",
    "    float dl = length(d) + 0.0001;",
    "    float rep = (1.0 - smoothstep(0.0, 0.75, dl)) * uPointerZ;",
    "    pc.xy += (d / dl) * rep * 0.55;",
    "    pc.z += rep * 0.30 * sin(seed * 40.0 + t * 2.0);",
    "  }",
    "  float persp = perspOf(pc);",
    "  vDepth = clamp((persp - 0.42) / 0.26, 0.0, 1.0);",
    "  vSeed = seed;",
    "  if (uDust > 0.5) {",
    "    float tw = 0.5 + 0.5 * sin(t * 1.7 + seed * 60.0);",
    "    vTwinkle = 0.3 + 0.7 * tw * tw;",
    "  } else {",
    "    vTwinkle = 0.72 + 0.28 * sin(t * 2.4 + seed * 40.0);",
    "  }",
    "  vec2 px = toPx(pc);",
    "  gl_Position = vec4(toClip(px), 0.0, 1.0);",
    "  gl_PointSize = uSize * aMeta.x * (0.45 + vDepth * 0.95) * uDpr * (uDust > 0.5 ? 0.7 : 1.0);",
    "}"
  ].join("\n");

  // ---------- Mesh (faceted core + wire lattice share this vertex shader) ----------
  var VERT_MESH = VCOMMON + "\n" + [
    "attribute vec2 aUV;",
    "uniform float uInflate;",
    "uniform float uDpr;",
    "varying vec3 vView;",
    "varying vec2 vUV;",
    "varying float vDepth;",
    "varying float vSeed;",
    "varying float vFlash;",
    "void main(){",
    "  vec3 p = morphShape(aUV);",
    "  float wave = 0.024 * sin(uTime * 1.5 + p.y * 3.5 + p.x * 3.0) + 0.012 * sin(uTime * 2.2 + p.z * 4.5);",
    "  p *= (1.0 + wave + uPulse * 0.16) * uInflate;",
    "  float cs = cos(uSpin), ss = sin(uSpin);",
    "  p = vec3(p.x * cs - p.z * ss, p.y, p.x * ss + p.z * cs);",
    "  vec3 pc = camera(p);",
    "  vView = pc;",
    "  vUV = aUV;",
    "  vDepth = clamp((perspOf(pc) - 0.42) / 0.26, 0.0, 1.0);",
    "  vSeed = aUV.y;",
    "  vFlash = uPulse;",
    "  vec2 px = toPx(pc);",
    "  gl_Position = vec4(toClip(px), pc.z * 0.4, 1.0);",
    "}"
  ].join("\n");

  // ---------- Orbital rings ----------
  var VERT_RING = VCOMMON + "\n" + [
    "attribute float aAng;",
    "attribute vec3 aRing;",
    "uniform float uSize;",
    "uniform float uDpr;",
    "varying float vDepth;",
    "varying float vSeed;",
    "varying float vTwinkle;",
    "void main(){",
    "  float ang = aAng + uTime * aRing.z;",
    "  vec3 p = vec3(cos(ang) * aRing.x, 0.0, sin(ang) * aRing.x);",
    "  float ct = cos(aRing.y), st = sin(aRing.y);",
    "  p = vec3(p.x, p.y * ct - p.z * st, p.y * st + p.z * ct);",
    "  float dir = aRing.z > 0.0 ? 1.0 : -1.0;",
    "  float prec = uTime * 0.22 * dir + aRing.y;",
    "  float cz = cos(prec), sz = sin(prec);",
    "  p = vec3(p.x * cz - p.y * sz, p.x * sz + p.y * cz, p.z);",
    "  p *= 1.0 + uPulse * 0.14;",
    "  vec3 pc = camera(p);",
    "  vDepth = clamp((perspOf(pc) - 0.42) / 0.26, 0.0, 1.0);",
    "  vSeed = aRing.y * 0.5;",
    "  vTwinkle = 0.5 + 0.5 * sin(aAng * 3.0 + uTime * 3.0 + aRing.x * 10.0);",
    "  vec2 px = toPx(pc);",
    "  gl_Position = vec4(toClip(px), 0.0, 1.0);",
    "  gl_PointSize = uSize * (0.6 + vDepth * 0.9) * uDpr;",
    "}"
  ].join("\n");

  var FRAG_DOT = [
    "precision mediump float;",
    "uniform vec3 uColorA, uColorB;",
    "uniform float uOpacity;",
    "varying float vDepth;",
    "varying float vSeed;",
    "varying float vTwinkle;",
    "void main(){",
    "  vec2 c = gl_PointCoord - 0.5;",
    "  float r = length(c);",
    "  if (r > 0.5) discard;",
    "  float core = 1.0 - smoothstep(0.0, 0.26, r);",
    "  float halo = 1.0 - smoothstep(0.0, 0.5, r);",
    "  float a = core * core * 0.95 + halo * halo * 0.5;",
    "  vec3 col = mix(uColorA, uColorB, clamp(vSeed * 0.7 + (1.0 - vDepth) * 0.45, 0.0, 1.0));",
    "  col += vec3(0.3) * core * core;",
    "  gl_FragColor = vec4(col, a * uOpacity * vTwinkle * (0.22 + vDepth * 0.9));",
    "}"
  ].join("\n");

  var FRAG_RINGLINE = [
    "precision mediump float;",
    "uniform vec3 uColorA, uColorB;",
    "uniform float uOpacity;",
    "varying float vDepth;",
    "varying float vSeed;",
    "varying float vTwinkle;",
    "void main(){",
    "  vec3 col = mix(uColorA, uColorB, clamp(vSeed + 0.5, 0.0, 1.0));",
    "  float a = uOpacity * (0.08 + 0.6 * vTwinkle) * (0.35 + vDepth * 0.65);",
    "  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));",
    "}"
  ].join("\n");

  var FRAG_MESH = [
    derivExt ? "#extension GL_OES_standard_derivatives : enable" : "",
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform vec3 uInk, uColorA, uColorB;",
    "uniform float uOpacity;",
    "varying vec3 vView;",
    "varying vec2 vUV;",
    "varying float vDepth;",
    "varying float vSeed;",
    "varying float vFlash;",
    "void main(){",
    "  vec3 n;",
    "#ifdef GL_OES_standard_derivatives",
    "  n = normalize(cross(dFdx(vView), dFdy(vView)));",
    "#else",
    "  n = normalize(vView + vec3(0.0, 0.0, 0.001));",
    "#endif",
    "  if (n.z > 0.0) n = -n;",
    "  vec3 L1 = normalize(vec3(0.45, 0.75, -0.7));",
    "  vec3 L2 = normalize(vec3(-0.7, -0.35, -0.35));",
    "  float d1 = max(dot(n, L1), 0.0);",
    "  float d2 = max(dot(n, L2), 0.0);",
    "  float rim = pow(1.0 - max(dot(n, vec3(0.0, 0.0, -1.0)), 0.0), 2.4);",
    "  vec3 col = uInk * (0.9 + 0.9 * d1);",
    "  col += uColorA * (0.10 + d1 * d1 * 0.85);",
    "  col += uColorB * (d2 * d2 * 0.55);",
    "  col += uColorA * rim * 1.6;",
    "  col += vec3(1.0) * pow(d1, 26.0) * 0.9;",
    "  col += uColorA * vFlash * 1.5;",
    "  gl_FragColor = vec4(col, clamp(uOpacity * (0.78 + rim * 0.22), 0.0, 1.0));",
    "}"
  ].join("\n");

  var FRAG_WIRE = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform vec3 uColorA, uColorB;",
    "uniform float uOpacity;",
    "uniform float uTime;",
    "varying vec3 vView;",
    "varying vec2 vUV;",
    "varying float vDepth;",
    "varying float vSeed;",
    "varying float vFlash;",
    "void main(){",
    "  float dash = 0.5 + 0.5 * sin(vUV.x * 64.0 + vUV.y * 42.0 - uTime * 2.0);",
    "  vec3 col = mix(uColorA, uColorB, 0.5 + 0.5 * sin(vUV.y * 18.0 + uTime * 0.7));",
    "  float a = uOpacity * (0.12 + 0.88 * dash * dash) * (0.30 + vDepth * 0.70) + vFlash * 0.45;",
    "  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));",
    "}"
  ].join("\n");

  // ---------- Compile / link ----------
  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error("Shader error: " + gl.getShaderInfoLog(sh));
    }
    return sh;
  }
  function link(vs, fs) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error("Link error: " + gl.getProgramInfoLog(p));
    }
    return p;
  }
  var UNIFORM_NAMES = [
    "uW", "uW4", "uCam", "uPointer", "uPointerZ", "uPulse", "uTime", "uSpin",
    "uScale", "uCenter", "uRes", "uDpr", "uOpacity", "uSize", "uDust", "uInflate",
    "uColorA", "uColorB", "uInk"
  ];
  function makeProgram(vs, fs, attribNames) {
    var raw = link(vs, fs);
    var o = { p: raw, u: {}, a: {} };
    for (var i = 0; i < UNIFORM_NAMES.length; i++) o.u[UNIFORM_NAMES[i]] = gl.getUniformLocation(raw, UNIFORM_NAMES[i]);
    for (var j = 0; j < attribNames.length; j++) o.a[attribNames[j]] = gl.getAttribLocation(raw, attribNames[j]);
    return o;
  }

  var progPoints = null, progMesh = null, progWire = null, progRing = null, progRingDot = null;
  try {
    progPoints = makeProgram(VERT_POINTS, FRAG_DOT, ["aUV", "aMeta"]);
    progMesh = makeProgram(VERT_MESH, FRAG_MESH, ["aUV"]);
    progWire = makeProgram(VERT_MESH, FRAG_WIRE, ["aUV"]);
    progRing = makeProgram(VERT_RING, FRAG_RINGLINE, ["aAng", "aRing"]);
    progRingDot = makeProgram(VERT_RING, FRAG_DOT, ["aAng", "aRing"]);
  } catch (err) {
    console.error("Scene3D: " + (err && err.message));
    document.documentElement.classList.add("no-webgl");
    return;
  }

  // ---------- Geometry helpers ----------
  function makeBuffer(data) {
    var b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  }

  // Particles: aUV + aMeta(size, seed)
  var DOT_COUNT = 15000;
  var dotData = new Float32Array(DOT_COUNT * 4);
  for (var i = 0; i < DOT_COUNT; i++) {
    var u = ((i * 0.61803398875) % 1 + 1) % 1;
    var v = ((i * 0.75487766625) % 1 + 1) % 1;
    if (i % 3 === 0) { u = Math.random(); v = Math.random(); }
    var size = 1.0 + Math.random() * 2.0;
    if (i % 11 === 0) size = 3.0 + Math.random() * 2.4;
    dotData[i * 4] = u;
    dotData[i * 4 + 1] = v;
    dotData[i * 4 + 2] = size;
    dotData[i * 4 + 3] = Math.random();
  }
  var dotBuffer = makeBuffer(dotData);

  // Dust: ambient particles floating in a volume
  var DUST_COUNT = 1500;
  var dustData = new Float32Array(DUST_COUNT * 4);
  for (var di = 0; di < DUST_COUNT; di++) {
    dustData[di * 4] = Math.random() * 2 - 1;
    dustData[di * 4 + 1] = Math.random() * 2 - 1;
    dustData[di * 4 + 2] = 0.8 + Math.random() * 1.8;
    dustData[di * 4 + 3] = Math.random();
  }
  var dustBuffer = makeBuffer(dustData);

  // Mesh + wire lattice from a shared UV grid
  var NU = 26, NV = 52;
  function gridTriangles(nu, nv) {
    var out = new Float32Array(nu * nv * 24);
    var k = 0;
    for (var a = 0; a < nu; a++) {
      for (var b = 0; b < nv; b++) {
        var u0 = a / nu, u1 = (a + 1) / nu, v0 = b / nv, v1 = (b + 1) / nv;
        out[k++] = u0; out[k++] = v0; out[k++] = u1; out[k++] = v0; out[k++] = u1; out[k++] = v1;
        out[k++] = u0; out[k++] = v0; out[k++] = u1; out[k++] = v1; out[k++] = u0; out[k++] = v1;
      }
    }
    return out;
  }
  function gridLines(nu, nv) {
    var segs = [];
    var a, b;
    for (a = 0; a <= nu; a++) {
      for (b = 0; b < nv; b++) segs.push(a / nu, b / nv, a / nu, (b + 1) / nv);
    }
    for (b = 0; b <= nv; b++) {
      for (a = 0; a < nu; a++) segs.push(a / nu, b / nv, (a + 1) / nu, b / nv);
    }
    return new Float32Array(segs);
  }
  var meshData = gridTriangles(NU, NV);
  var wireData = gridLines(NU, NV);
  var meshBuffer = makeBuffer(meshData);
  var wireBuffer = makeBuffer(wireData);
  var meshVerts = meshData.length / 2;
  var wireVerts = wireData.length / 2;

  // Rings: aAng + aRing(radius, tilt, speed)
  var RINGS = [
    [1.16, 0.55, 0.55],
    [1.32, 1.15, -0.42],
    [0.98, -0.35, 0.75],
    [1.46, 2.0, -0.30]
  ];
  var RING_SEG = 200;
  var ringData = [];
  for (var ri = 0; ri < RINGS.length; ri++) {
    var R = RINGS[ri];
    for (var s = 0; s < RING_SEG; s++) {
      var a0 = (s / RING_SEG) * Math.PI * 2;
      var a1 = ((s + 1) / RING_SEG) * Math.PI * 2;
      ringData.push(a0, R[0], R[1], R[2], a1, R[0], R[1], R[2]);
    }
  }
  var ringArr = new Float32Array(ringData);
  var ringBuffer = makeBuffer(ringArr);
  var ringVerts = ringArr.length / 4;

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

  // ---------- Scene state ----------
  var SECTION_IDS = ["hero", "about", "projects", "lab", "opensource", "academics", "contact"];
  // shapes: 0 sphere, 1 torus, 2 box, 3 octahedron, 4 trefoil knot
  var SECTION_SHAPE = { hero: 4, about: 1, projects: 2, lab: 3, opensource: 1, academics: 0, contact: 4 };
  var sections = SECTION_IDS.map(function (id) { return document.getElementById(id); });
  var activeSection = "";
  var targetW = [0, 0, 0, 0, 1];
  var curW = [0, 0, 0, 0, 1];

  function pickSection() {
    var mid = window.innerHeight * 0.5;
    var current = "hero";
    for (var i = 0; i < sections.length; i++) {
      var sec = sections[i];
      if (!sec) continue;
      var r = sec.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) { current = SECTION_IDS[i]; break; }
    }
    if (current !== activeSection) {
      activeSection = current;
      var idx = SECTION_SHAPE[current] !== undefined ? SECTION_SHAPE[current] : 0;
      targetW = [0, 0, 0, 0, 0];
      targetW[idx] = 1;
    }
  }
  window.addEventListener("scroll", pickSection, { passive: true });
  pickSection();

  // Sculpture home: open right area of the hero, right edge of other sections.
  var centerX = 0, centerY = 0, centerInit = false;
  function targetCenter() {
    var desktop = W > 1024;
    if (activeSection === "hero") {
      return desktop ? [W * 0.84, H * 0.50] : [W * 0.5, H * 0.36];
    }
    return desktop ? [W * 1.07, H * 0.50] : [W * 1.02, H * 0.55];
  }
  function fieldCenter() { return [centerX, centerY]; }
  function fieldScale() {
    if (W > 1024) return Math.max(130, Math.min(H * 0.34, W * 0.24, 400));
    return Math.max(110, Math.min(W * 0.46, H * 0.30));
  }

  var targetYaw = 0, targetPitch = 0.28;
  var curYaw = 0, curPitch = 0.28;
  var manualYaw = 0, manualPitch = 0;
  var velYaw = 0, velPitch = 0;
  var dragging = false, dragX = 0, dragY = 0;
  var pointerWorld = [10, 10], pointerStrength = 0, pointerTarget = 0;
  var pulse = 0;

  function isInteractive(t) {
    return !!(t && t.closest && t.closest("a,button,input,textarea,select,kbd,.drawer,.cmd-box,.work-card,.oss-card,.lab-shell,.spec-card,.topbar,.rail"));
  }

  window.addEventListener("pointermove", function (e) {
    if (dragging) {
      var dx = e.clientX - dragX;
      var dy = e.clientY - dragY;
      dragX = e.clientX;
      dragY = e.clientY;
      manualYaw += dx * 0.008;
      manualPitch = Math.max(-1.0, Math.min(1.0, manualPitch + dy * 0.005));
      velYaw = dx * 0.38;
      velPitch = dy * 0.24;
      return;
    }
    if (!finePointer) return;
    var nx = e.clientX / W - 0.5;
    var ny = e.clientY / H - 0.5;
    targetYaw = nx * 0.9;
    targetPitch = 0.28 + ny * 0.36;
    var c = fieldCenter();
    var s = fieldScale() * 0.548;
    pointerWorld = [(e.clientX - c[0]) / s, -(e.clientY - c[1]) / s];
    pointerTarget = 1;
  }, { passive: true });
  window.addEventListener("pointerleave", function () { pointerTarget = 0; });
  window.addEventListener("pointerup", function () { dragging = false; });
  window.addEventListener("pointercancel", function () { dragging = false; });

  window.addEventListener("pointerdown", function (e) {
    if (isInteractive(e.target)) return;
    if (e.pointerType === "mouse" && e.button === 0) {
      dragging = true;
      dragX = e.clientX;
      dragY = e.clientY;
      velYaw = 0;
      velPitch = 0;
    }
    pulse = 1;
  });

  // ---------- Colors (smooth theme blend) ----------
  var colA = [0.79, 1.0, 0.23], colB = [0.33, 0.88, 1.0], ink = [0.035, 0.05, 0.025];

  // ---------- Frame state ----------
  var animTime = 0, spinAngle = 0, camYaw = 0, camPitch = 0.28, camRoll = 0;
  var pointerPitch = 0;

  // ---------- Draw ----------
  var PT_LAYOUT = [{ n: "aUV", s: 2, o: 0, st: 16 }, { n: "aMeta", s: 2, o: 2, st: 16 }];
  var MESH_LAYOUT = [{ n: "aUV", s: 2, o: 0, st: 8 }];
  var RING_LAYOUT = [{ n: "aAng", s: 1, o: 0, st: 16 }, { n: "aRing", s: 3, o: 1, st: 16 }];

  function setUniforms(prog, opts) {
    var u = prog.u;
    var c = fieldCenter();
    if (u.uW) gl.uniform4f(u.uW, curW[0], curW[1], curW[2], curW[3]);
    if (u.uW4) gl.uniform1f(u.uW4, curW[4]);
    if (u.uCam) gl.uniform3f(u.uCam, camYaw, camPitch, camRoll);
    if (u.uPointer) gl.uniform2f(u.uPointer, pointerWorld[0], pointerWorld[1]);
    if (u.uPointerZ) gl.uniform1f(u.uPointerZ, pointerStrength);
    if (u.uPulse) gl.uniform1f(u.uPulse, pulse);
    if (u.uTime) gl.uniform1f(u.uTime, animTime);
    if (u.uSpin) gl.uniform1f(u.uSpin, spinAngle);
    if (u.uScale) gl.uniform1f(u.uScale, fieldScale() * DPR);
    if (u.uCenter) gl.uniform2f(u.uCenter, c[0] * DPR, c[1] * DPR);
    if (u.uRes) gl.uniform2f(u.uRes, canvas.width, canvas.height);
    if (u.uDpr) gl.uniform1f(u.uDpr, DPR);
    if (u.uDust) gl.uniform1f(u.uDust, 0);
    if (u.uInflate) gl.uniform1f(u.uInflate, 1);
    if (u.uColorA) gl.uniform3f(u.uColorA, colA[0], colA[1], colA[2]);
    if (u.uColorB) gl.uniform3f(u.uColorB, colB[0], colB[1], colB[2]);
    if (u.uInk) gl.uniform3f(u.uInk, ink[0], ink[1], ink[2]);
    if (u.uOpacity) gl.uniform1f(u.uOpacity, opts.opacity);
    if (u.uSize) gl.uniform1f(u.uSize, opts.size || 1);
    if (u.uDust && opts.dust !== undefined) gl.uniform1f(u.uDust, opts.dust);
    if (u.uInflate && opts.inflate !== undefined) gl.uniform1f(u.uInflate, opts.inflate);
  }

  function drawLayer(prog, buffer, defs, mode, count, opts) {
    gl.useProgram(prog.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    var enabled = [];
    for (var i = 0; i < defs.length; i++) {
      var loc = prog.a[defs[i].n];
      if (loc >= 0) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, defs[i].s, gl.FLOAT, false, defs[i].st, defs[i].o * 4);
        enabled.push(loc);
      }
    }
    setUniforms(prog, opts);
    gl.drawArrays(mode, 0, count);
    for (var k = 0; k < enabled.length; k++) gl.disableVertexAttribArray(enabled[k]);
  }

  // ---------- Render loop ----------
  var tStart = performance.now();
  var lastT = tStart;

  function frame(now) {
    var dt = Math.min((now - lastT) * 0.001, 0.05);
    lastT = now;
    var tSec = (now - tStart) * 0.001;

    // morph weights ease toward the section shape
    var mk = Math.min(1, dt * 3.0);
    var sum = 0;
    for (var i = 0; i < 5; i++) {
      curW[i] += (targetW[i] - curW[i]) * mk;
      sum += curW[i];
    }
    sum = sum || 1;
    for (var j = 0; j < 5; j++) curW[j] /= sum;

    // theme color blend
    var light = currentTheme() === "light";
    var tA = light ? [0.27, 0.42, 0.02] : [0.79, 1.0, 0.23];
    var tB = light ? [0.04, 0.45, 0.52] : [0.33, 0.88, 1.0];
    var tInk = light ? [0.06, 0.09, 0.05] : [0.035, 0.05, 0.025];
    var ck = Math.min(1, dt * 5);
    for (var ci = 0; ci < 3; ci++) {
      colA[ci] += (tA[ci] - colA[ci]) * ck;
      colB[ci] += (tB[ci] - colB[ci]) * ck;
      ink[ci] += (tInk[ci] - ink[ci]) * ck;
    }

    // sculpture position eases to its home (hero right area -> right edge)
    var tc = targetCenter();
    if (!centerInit) { centerX = tc[0]; centerY = tc[1]; centerInit = true; }
    var posK = Math.min(1, dt * 2.4);
    centerX += (tc[0] - centerX) * posK;
    centerY += (tc[1] - centerY) * posK;

    // camera + pointer + drag inertia
    var pk = Math.min(1, dt * 3.5);
    curYaw += (targetYaw - curYaw) * pk;
    curPitch += (targetPitch - curPitch) * pk;
    if (!dragging) {
      manualYaw += velYaw * dt;
      manualPitch = Math.max(-1.0, Math.min(1.0, manualPitch + velPitch * dt));
      var damp = Math.pow(0.92, dt * 60);
      velYaw *= damp;
      velPitch *= damp;
    }
    pointerStrength += (pointerTarget - pointerStrength) * Math.min(1, dt * 4);
    animTime = reduceMotion ? 0 : tSec;
    camYaw = manualYaw + curYaw + (reduceMotion ? 0 : Math.sin(tSec * 0.21) * 0.20 + tSec * 0.08);
    camPitch = 0.28 + manualPitch + (reduceMotion ? 0 : Math.sin(tSec * 0.17) * 0.05);
    camRoll = reduceMotion ? 0 : Math.sin(tSec * 0.13) * 0.045;
    spinAngle = reduceMotion ? 0.6 : tSec * 0.32;
    if (reduceMotion) pulse = 0;
    else pulse *= Math.pow(0.94, dt * 60);

    gl.clearColor(0, 0, 0, 0);
    gl.clearDepth(1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);

    // 1. dust + swirling particles
    gl.blendFunc(gl.SRC_ALPHA, light ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
    drawLayer(progPoints, dustBuffer, PT_LAYOUT, gl.POINTS, DUST_COUNT, { dust: 1, opacity: light ? 0.5 : 0.62, size: 1.9 });
    drawLayer(progPoints, dotBuffer, PT_LAYOUT, gl.POINTS, DOT_COUNT, { dust: 0, opacity: light ? 0.85 : 0.78, size: 2.6 });

    // 2. faceted core with depth so front faces win
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.depthFunc(gl.LEQUAL);
    drawLayer(progMesh, meshBuffer, MESH_LAYOUT, gl.TRIANGLES, meshVerts, { inflate: 1.0, opacity: light ? 0.95 : 0.94 });
    gl.disable(gl.DEPTH_TEST);

    // 3. glowing wire lattice + orbital rings on top
    gl.blendFunc(gl.SRC_ALPHA, light ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
    drawLayer(progWire, wireBuffer, MESH_LAYOUT, gl.LINES, wireVerts, { inflate: 1.004, opacity: light ? 0.45 : 0.55 });
    drawLayer(progRing, ringBuffer, RING_LAYOUT, gl.LINES, ringVerts, { opacity: light ? 0.75 : 1.0 });
    drawLayer(progRingDot, ringBuffer, RING_LAYOUT, gl.POINTS, ringVerts, { opacity: light ? 0.7 : 0.95, size: 3.2 });

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
