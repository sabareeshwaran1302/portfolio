import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { HOTSPOTS } from "../data/content";
import { clamp, smoothstep } from "../lib/utils";
import { hotspotScreen } from "./hotspotBus";

type ThemeMode = "dark" | "light";

const PALETTES: Record<ThemeMode, { bg: string; a: string; b: string; ice: string }> = {
  dark: { bg: "#04060c", a: "#3fe0ff", b: "#9b7bff", ice: "#9cc4ff" },
  light: { bg: "#eef2f9", a: "#0b8fb0", b: "#6747f0", ice: "#3366cc" },
};

const HOTSPOT_LOCAL: Record<string, [number, number, number]> = {
  core: [1.05, 1.35, 0.6],
  ring: [-2.2, 0.45, 0.3],
  cluster: [0.95, -1.75, 0.5],
};

/* ------------------------------------------------------------------ */
/* Shaders                                                             */
/* ------------------------------------------------------------------ */

const CORE_VERT = `
uniform float uTime;
uniform float uPulse;
varying vec3 vWorldPos;
varying vec3 vViewPos;
varying vec3 vNormalW;

void main() {
  vec3 p = position;
  float ripple = sin(p.x * 3.1 + uTime * 0.9) * sin(p.y * 2.7 - uTime * 0.7) * sin(p.z * 3.3 + uTime * 0.5);
  p += normal * (0.04 * ripple + 0.055 * uPulse);
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vWorldPos = wp.xyz;
  vec4 mv = viewMatrix * wp;
  vViewPos = mv.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * mv;
}
`;

const CORE_FRAG = `
precision highp float;
uniform float uTime;
uniform float uPulse;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uBg;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vWorldPos;
varying vec3 vViewPos;
varying vec3 vNormalW;

void main() {
  vec3 n = normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos)));
  if (dot(n, vNormalW) < 0.0) n = -n;

  vec3 viewDir = normalize(-vViewPos);
  float fres = pow(1.0 - clamp(dot(n, viewDir), 0.0, 1.0), 2.4);

  vec3 l1 = normalize(vec3(2.6, 4.0, 3.4));
  vec3 l2 = normalize(vec3(-3.2, -1.4, 2.2));
  float d1 = max(dot(n, l1), 0.0);
  float d2 = max(dot(n, l2), 0.0);

  vec3 base = mix(vec3(0.02, 0.035, 0.075), vec3(0.07, 0.11, 0.2), d1);
  vec3 col = base;
  col += uColorA * d1 * (0.35 + 0.35 * uPulse);
  col += uColorB * d2 * 0.32;
  col += mix(uColorA, uColorB, fres) * fres * (0.7 + 1.1 * uPulse);

  // A thin band of light sweeps across the shell.
  float band = smoothstep(0.965, 1.0, sin(vWorldPos.y * 7.0 - uTime * 1.3));
  col += mix(uColorA, uColorB, 0.4) * band * 0.3;

  float fog = smoothstep(uFogNear, uFogFar, length(vViewPos));
  col = mix(col, uBg, fog);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const PARTICLE_VERT = `
attribute float aSeed;
uniform float uTime;
uniform float uSize;
uniform float uPixelRatio;
uniform float uPulse;
varying float vSeed;

void main() {
  vec3 p = position;
  float angle = uTime * (0.04 + aSeed * 0.06) + aSeed * 12.0;
  float c = cos(angle);
  float s = sin(angle);
  p.xz = mat2(c, -s, s, c) * p.xz;
  p.y += sin(uTime * 0.5 + aSeed * 20.0) * 0.18;
  p *= 1.0 + uPulse * 0.05;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPixelRatio * (1.0 + aSeed * 1.5) * (9.0 / max(0.1, -mv.z));
  vSeed = aSeed;
}
`;

const PARTICLE_FRAG = `
precision highp float;
uniform vec3 uColorA;
uniform vec3 uColorB;
varying float vSeed;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.0, d);
  vec3 col = mix(uColorA, uColorB, vSeed);
  gl_FragColor = vec4(col, a * a * 0.85);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const ATMOS_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const ATMOS_FRAG = `
precision highp float;
uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uOpacity;
varying vec2 vUv;

void main() {
  vec2 p = vUv - 0.5;
  float d = length(p) * 2.0;
  float glow = pow(max(0.0, 1.0 - d), 3.0);
  float angle = atan(p.y, p.x);
  float rays = 0.78 + 0.22 * sin(angle * 6.0 + uTime * 0.4);
  vec3 col = mix(uColorA, uColorB, vUv.y);
  gl_FragColor = vec4(col * glow * rays * uOpacity, glow * uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */

function buildNetwork() {
  const count = 26;
  const nodes: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    nodes.push(
      new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r).multiplyScalar(1.85)
    );
  }

  const edgePositions: number[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < count; i++) {
    const neighbors = nodes
      .map((node, j) => ({ j, d: i === j ? Infinity : nodes[i].distanceTo(node) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 2);
    for (const { j } of neighbors) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edgePositions.push(
        nodes[i].x,
        nodes[i].y,
        nodes[i].z,
        nodes[j].x,
        nodes[j].y,
        nodes[j].z
      );
    }
  }

  const edges = new THREE.BufferGeometry();
  edges.setAttribute("position", new THREE.Float32BufferAttribute(edgePositions, 3));

  const pointPositions: number[] = [];
  nodes.forEach((n) => pointPositions.push(n.x, n.y, n.z));
  const points = new THREE.BufferGeometry();
  points.setAttribute("position", new THREE.Float32BufferAttribute(pointPositions, 3));

  return { edges, points };
}

function buildParticles(count: number) {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const r = 2.3 + Math.pow(Math.random(), 0.7) * 3.4;
    const theta = Math.random() * Math.PI * 2;
    const cosPhi = Math.random() * 2 - 1;
    const sinPhi = Math.sqrt(1 - cosPhi * cosPhi);
    positions[i * 3] = Math.cos(theta) * sinPhi * r;
    positions[i * 3 + 1] = cosPhi * r * 0.8;
    positions[i * 3 + 2] = Math.sin(theta) * sinPhi * r * 0.7;
    seeds[i] = Math.random();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  return { geometry };
}

const RINGS: {
  radius: number;
  tube: number;
  tilt: [number, number, number];
  tone: "a" | "b" | "ice";
  speed: number;
  satellites: number;
}[] = [
  { radius: 2.05, tube: 0.008, tilt: [1.12, 0.2, 0.1], tone: "a", speed: 0.22, satellites: 1 },
  { radius: 2.42, tube: 0.007, tilt: [1.35, -0.45, 0.6], tone: "b", speed: -0.16, satellites: 2 },
  { radius: 2.78, tube: 0.006, tilt: [1.02, 0.75, -0.35], tone: "ice", speed: 0.11, satellites: 1 },
];

const CRYSTALS = [
  { radius: 2.22, y: 0.9, size: 0.16, phase: 0.4, tone: "ice" as const },
  { radius: 2.5, y: -0.7, size: 0.12, phase: 2.6, tone: "a" as const },
];

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

function SceneContents({ theme, reduceMotion }: { theme: ThemeMode; reduceMotion: boolean }) {
  const { size, viewport, camera } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const coreMatRef = useRef<THREE.ShaderMaterial>(null);
  const atmosMatRef = useRef<THREE.ShaderMaterial>(null);
  const particleMatRef = useRef<THREE.ShaderMaterial>(null);
  const ringRefs = useRef<(THREE.Group | null)[]>([]);
  const crystalRefs = useRef<(THREE.Group | null)[]>([]);
  const elapsedRef = useRef(0);
  const initializedRef = useRef(false);

  const mobile = size.width < 820;
  const colors = PALETTES[theme];

  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const drag = useRef({ active: false, lastX: 0, lastY: 0, yaw: 0, pitch: 0, velX: 0, velY: 0 });
  const pulse = useRef(0);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const lightTarget = useMemo(() => new THREE.Object3D(), []);

  const coreGeo = useMemo(() => new THREE.IcosahedronGeometry(1.18, 4), []);
  const wireGeo = useMemo(
    () => new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.26, 1)),
    []
  );
  const network = useMemo(() => buildNetwork(), []);
  const particleCount = mobile ? 650 : 1700;
  const particles = useMemo(() => buildParticles(particleCount), [particleCount]);

  useEffect(
    () => () => {
      coreGeo.dispose();
      wireGeo.dispose();
      network.edges.dispose();
      network.points.dispose();
      particles.geometry.dispose();
    },
    [coreGeo, wireGeo, network, particles]
  );

  const coreUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uColorA: { value: new THREE.Color(PALETTES.dark.a) },
      uColorB: { value: new THREE.Color(PALETTES.dark.b) },
      uBg: { value: new THREE.Color(PALETTES.dark.bg) },
      uFogNear: { value: 8.6 },
      uFogFar: { value: 17 },
    }),
    []
  );

  const particleUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: mobile ? 0.075 : 0.085 },
      uPixelRatio: { value: Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio : 1) },
      uPulse: { value: 0 },
      uColorA: { value: new THREE.Color(PALETTES.dark.a) },
      uColorB: { value: new THREE.Color(PALETTES.dark.b) },
    }),
    [mobile]
  );

  const atmosUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(PALETTES.dark.a) },
      uColorB: { value: new THREE.Color(PALETTES.dark.b) },
      uOpacity: { value: theme === "dark" ? 0.55 : 0.32 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    if (atmosUniforms.uOpacity) {
      atmosUniforms.uOpacity.value = theme === "dark" ? 0.55 : 0.32;
    }
  }, [theme, atmosUniforms]);

  useEffect(() => {
    if (reduceMotion) return;

    const isInteractive = (target: EventTarget | null) =>
      target instanceof Element &&
      Boolean(
        target.closest(
          'a,button,input,textarea,select,label,kbd,[role="dialog"],[role="listbox"],.mobile-menu,.site-nav,.back-top,.cursor'
        )
      );

    const onMove = (event: PointerEvent) => {
      pointer.current.tx = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.ty = -((event.clientY / window.innerHeight) * 2 - 1);
      if (drag.current.active) {
        const dx = event.clientX - drag.current.lastX;
        const dy = event.clientY - drag.current.lastY;
        drag.current.lastX = event.clientX;
        drag.current.lastY = event.clientY;
        drag.current.yaw += dx * 0.007;
        drag.current.pitch = clamp(drag.current.pitch + dy * 0.0045, -0.85, 0.85);
        drag.current.velX = dx * 0.007;
        drag.current.velY = dy * 0.0045;
      }
    };

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || isInteractive(event.target)) return;
      drag.current.active = true;
      drag.current.lastX = event.clientX;
      drag.current.lastY = event.clientY;
      drag.current.velX = 0;
      drag.current.velY = 0;
      pulse.current = 1;
    };

    const onUp = () => {
      drag.current.active = false;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [reduceMotion]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const time = reduceMotion ? 0.6 : (elapsedRef.current += dt);

    const p = pointer.current;
    p.x += (p.tx - p.x) * Math.min(1, dt * 4.5);
    p.y += (p.ty - p.y) * Math.min(1, dt * 4.5);

    const d = drag.current;
    if (!d.active && !reduceMotion) {
      d.yaw += d.velX;
      d.pitch = clamp(d.pitch + d.velY, -0.85, 0.85);
      const damp = Math.pow(0.93, dt * 60);
      d.velX *= damp;
      d.velY *= damp;
    }
    pulse.current *= Math.pow(0.94, dt * 60);

    const heroProgress = reduceMotion
      ? 0
      : clamp(window.scrollY / Math.max(1, window.innerHeight), 0, 1.5);
    const sceneP = smoothstep(0, 1, clamp(heroProgress, 0, 1));

    const heroX = mobile ? viewport.width * 0.1 : viewport.width * 0.27;
    const heroY = mobile ? viewport.height * 0.34 : 0;
    const scrolledX = viewport.width * 0.46;
    const scrolledY = mobile ? viewport.height * 0.04 : 0;
    const heroScale = mobile ? 0.44 : size.width < 1200 ? 0.58 : 0.68;
    const scrolledScale = mobile ? 0.34 : heroScale * 0.82;

    const ease = reduceMotion ? 1 : 1 - Math.exp(-dt * 4.2);
    const root = rootRef.current;
    if (root) {
      const targetX = THREE.MathUtils.lerp(heroX, scrolledX, sceneP);
      const targetY = THREE.MathUtils.lerp(heroY, scrolledY, sceneP);
      const targetScale = THREE.MathUtils.lerp(heroScale, scrolledScale, sceneP);
      if (!initializedRef.current) {
        root.position.set(targetX, targetY, 0);
        root.scale.setScalar(targetScale);
        initializedRef.current = true;
      } else {
        root.position.x += (targetX - root.position.x) * ease;
        root.position.y += (targetY - root.position.y) * ease;
        root.scale.setScalar(root.scale.x + (targetScale - root.scale.x) * ease);
      }
    }

    const camEase = reduceMotion ? 1 : Math.min(1, dt * 2.2);
    camera.position.x += (p.x * 0.32 - camera.position.x) * camEase;
    camera.position.y += (p.y * 0.22 - camera.position.y) * camEase;
    camera.position.z += (9 - sceneP * 0.7 - camera.position.z) * camEase;
    camera.lookAt(0, 0, 0);

    const spin = spinRef.current;
    if (spin) {
      if (!d.active && !reduceMotion) d.yaw += dt * 0.09;
      spin.rotation.y = time * 0.14 + d.yaw + p.x * 0.22;
      spin.rotation.x = -0.14 + d.pitch * 0.9 + p.y * 0.14;
      spin.position.y = Math.sin(time * 0.55) * 0.05;
    }

    ringRefs.current.forEach((ring, i) => {
      if (ring) ring.rotation.z = time * RINGS[i].speed;
    });

    crystalRefs.current.forEach((crystal, i) => {
      if (crystal) {
        crystal.rotation.y = time * 0.5 + i;
        crystal.rotation.x = time * 0.3 + i * 0.7;
      }
    });

    if (coreMatRef.current) {
      const u = coreMatRef.current.uniforms;
      u.uTime.value = time;
      u.uPulse.value = pulse.current + sceneP * 0.12;
      (u.uColorA.value as THREE.Color).set(colors.a);
      (u.uColorB.value as THREE.Color).set(colors.b);
      (u.uBg.value as THREE.Color).set(colors.bg);
    }

    if (particleMatRef.current) {
      const u = particleMatRef.current.uniforms;
      u.uTime.value = time;
      u.uPulse.value = pulse.current;
      (u.uColorA.value as THREE.Color).set(colors.a);
      (u.uColorB.value as THREE.Color).set(colors.b);
    }

    if (atmosMatRef.current) {
      const u = atmosMatRef.current.uniforms;
      u.uTime.value = time;
      (u.uColorA.value as THREE.Color).set(colors.a);
      (u.uColorB.value as THREE.Color).set(colors.b);
    }

    if (spin) {
      spin.updateWorldMatrix(true, false);
      for (const hotspot of HOTSPOTS) {
        const local = HOTSPOT_LOCAL[hotspot.id];
        const slot = hotspotScreen[hotspot.id];
        if (!local || !slot) continue;
        tmp.set(local[0], local[1], local[2]).applyMatrix4(spin.matrixWorld).project(camera);
        slot.x = (tmp.x * 0.5 + 0.5) * size.width;
        slot.y = (-tmp.y * 0.5 + 0.5) * size.height;
        slot.visible =
          tmp.z < 1 && sceneP < 0.55 && Math.abs(tmp.x) < 1 && Math.abs(tmp.y) < 1;
      }
    }
  });

  const ringColor = (tone: "a" | "b" | "ice") =>
    tone === "a" ? colors.a : tone === "b" ? colors.b : colors.ice;

  return (
    <>
      <fog attach="fog" args={[colors.bg, 11, 24]} />
      <ambientLight intensity={theme === "dark" ? 0.55 : 1.15} />
      <pointLight position={[3.5, 2.5, 4]} intensity={38} distance={14} color={colors.a} />
      <pointLight position={[-4, -2.5, 2.5]} intensity={30} distance={14} color={colors.b} />

      <group ref={rootRef}>
        <primitive object={lightTarget} />
        <directionalLight
          position={[4, 8, 5]}
          intensity={2.6}
          color="#e9f7ff"
          castShadow
          target={lightTarget}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={1}
          shadow-camera-far={24}
          shadow-camera-left={-4}
          shadow-camera-right={4}
          shadow-camera-top={4}
          shadow-camera-bottom={-4}
          shadow-bias={-0.0005}
        />

        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.55, 0]}>
          <circleGeometry args={[3.6, 48]} />
          <shadowMaterial transparent opacity={theme === "dark" ? 0.32 : 0.16} />
        </mesh>

        <mesh position={[0, 0, -1.4]}>
          <planeGeometry args={[9.5, 9.5]} />
          <shaderMaterial
            ref={atmosMatRef}
            vertexShader={ATMOS_VERT}
            fragmentShader={ATMOS_FRAG}
            uniforms={atmosUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        <group ref={spinRef}>
          <mesh castShadow geometry={coreGeo}>
            <shaderMaterial
              ref={coreMatRef}
              vertexShader={CORE_VERT}
              fragmentShader={CORE_FRAG}
              uniforms={coreUniforms}
            />
          </mesh>

          <lineSegments geometry={wireGeo}>
            <lineBasicMaterial
              color={colors.a}
              transparent
              opacity={0.3}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </lineSegments>

          <group>
            {RINGS.map((ring, i) => (
              <group key={i} rotation={ring.tilt}>
                <group
                  ref={(el) => {
                    ringRefs.current[i] = el;
                  }}
                >
                  <mesh>
                    <torusGeometry args={[ring.radius, ring.tube, 6, 200]} />
                    <meshStandardMaterial
                      color={ringColor(ring.tone)}
                      emissive={ringColor(ring.tone)}
                      emissiveIntensity={1.15}
                      metalness={0.85}
                      roughness={0.25}
                      transparent
                      opacity={0.9}
                    />
                  </mesh>
                  {Array.from({ length: ring.satellites }).map((_, k) => {
                    const angle = (k / ring.satellites) * Math.PI * 2 + i;
                    return (
                      <mesh
                        key={k}
                        position={[
                          Math.cos(angle) * ring.radius,
                          Math.sin(angle) * ring.radius,
                          0,
                        ]}
                        castShadow
                      >
                        <sphereGeometry args={[0.055, 16, 16]} />
                        <meshStandardMaterial
                          color={ringColor(ring.tone)}
                          emissive={ringColor(ring.tone)}
                          emissiveIntensity={2.2}
                          toneMapped={false}
                        />
                      </mesh>
                    );
                  })}
                </group>
              </group>
            ))}
          </group>

          <group>
            {CRYSTALS.map((crystal, i) => (
              <group
                key={i}
                ref={(el) => {
                  crystalRefs.current[i] = el;
                }}
              >
                <mesh
                  position={[
                    Math.cos(crystal.phase) * crystal.radius,
                    crystal.y,
                    Math.sin(crystal.phase) * crystal.radius,
                  ]}
                  castShadow
                >
                  <octahedronGeometry args={[crystal.size, 0]} />
                  <meshPhysicalMaterial
                    color={ringColor(crystal.tone)}
                    metalness={0.85}
                    roughness={0.12}
                    clearcoat={1}
                    clearcoatRoughness={0.08}
                    emissive={ringColor(crystal.tone)}
                    emissiveIntensity={0.4}
                  />
                </mesh>
              </group>
            ))}
          </group>

          <lineSegments geometry={network.edges}>
            <lineBasicMaterial
              color={colors.ice}
              transparent
              opacity={0.2}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </lineSegments>

          <points geometry={network.points}>
            <pointsMaterial
              color={colors.ice}
              size={0.055}
              sizeAttenuation
              transparent
              opacity={0.9}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </points>
        </group>

        <points geometry={particles.geometry} frustumCulled={false}>
          <shaderMaterial
            ref={particleMatRef}
            vertexShader={PARTICLE_VERT}
            fragmentShader={PARTICLE_FRAG}
            uniforms={particleUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      </group>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Entry                                                               */
/* ------------------------------------------------------------------ */

function detectWebGL() {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function HeroScene({ theme }: { theme: ThemeMode }) {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    setWebgl(detectWebGL());
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(reduced.matches);
    const onReduced = () => setReduceMotion(reduced.matches);
    reduced.addEventListener("change", onReduced);

    const onVisibility = () => setRunning(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      reduced.removeEventListener("change", onReduced);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  if (webgl === false) {
    return <div className="scene-fallback" aria-hidden="true" />;
  }
  if (webgl === null) return null;

  return (
    <Canvas
      dpr={[1, 1.75]}
      shadows
      camera={{ position: [0, 0, 9], fov: 38, near: 0.1, far: 60 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        stencil: false,
      }}
      frameloop={reduceMotion ? "demand" : running ? "always" : "never"}
    >
      <SceneContents theme={theme} reduceMotion={reduceMotion} />
    </Canvas>
  );
}
