import { useEffect, useMemo, useRef } from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import * as THREE from "three"
import { prefersReducedMotion } from "../lib/animations"

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const FRAGMENT = /* glsl */ `
  precision highp float;

  uniform vec2 uRes;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uScroll;
  uniform vec3 uBg;
  uniform vec3 uDeep;
  uniform vec3 uBody;
  uniform vec3 uAccent;
  uniform vec3 uCaustic;
  uniform vec3 uFoam;

  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = m * p;
      a *= 0.5;
    }
    return v;
  }

  float liquidField(vec2 p, float t) {
    vec2 q = vec2(
      fbm(p * 1.15 + vec2(0.0, t * 0.14)),
      fbm(p * 1.15 + vec2(5.2, 1.3) - vec2(t * 0.10, 0.0))
    );
    vec2 r = vec2(
      fbm(p * 1.15 + 2.4 * q + vec2(1.7, 9.2) + t * 0.11),
      fbm(p * 1.15 + 2.4 * q + vec2(8.3, 2.8) - t * 0.09)
    );
    return fbm(p * 1.15 + 2.2 * r);
  }

  void main() {
    float aspect = uRes.x / uRes.y;
    vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
    float t = uTime;

    vec2 pp = uPointer;
    p += pp * 0.07;
    p.y += uScroll * 0.45;

    // ---- bulles ----
    vec2 refract = vec2(0.0);
    float rim = 0.0;
    float spec = 0.0;
    float inner = 0.0;
    float bodyMask = 0.0;

    for (int i = 0; i < 14; i++) {
      float fi = float(i);
      float h1 = hash21(vec2(fi * 7.13 + 0.5, 3.71));
      float h2 = hash21(vec2(fi * 3.31 + 1.3, 9.23));
      float h3 = hash21(vec2(fi * 1.77 + 2.1, 4.57));

      float radius = mix(0.018, 0.105, pow(h1, 2.2));
      float speed = mix(0.03, 0.085, h2) * (0.05 / max(radius, 0.02) + 0.6);
      float travel = fract(h3 + t * speed);
      float y = mix(-1.15, 1.15, travel);
      float fade = smoothstep(0.0, 0.08, travel) * (1.0 - smoothstep(0.9, 1.0, travel));
      float rad = radius * fade + 1e-4;

      float x = (h2 - 0.5) * aspect * 0.92
        + sin(t * (0.5 + h3 * 0.9) + h1 * 18.0) * 0.045
        + pp.x * 0.05 * (0.3 + h1);
      vec2 d = p - vec2(x, y);

      float wob = t * (0.9 + h3 * 1.1) + h1 * 6.283;
      float sq = 0.10 + 0.06 * sin(t * 1.7 + h2 * 9.0);
      vec2 dl = mat2(cos(wob), -sin(wob), sin(wob), cos(wob)) * d;
      dl.y /= (1.0 + sq);
      dl.x /= (1.0 - sq * 0.7);
      float r = length(dl) / rad;

      if (r < 1.06) {
        float inside = 1.0 - smoothstep(0.94, 1.02, r);
        refract += d * inside * 0.75;
        float edge = smoothstep(0.82, 0.99, r) * (1.0 - smoothstep(0.99, 1.04, r));
        rim += edge * (0.55 + 0.45 * h1);

        vec2 sp = d - vec2(-0.33, 0.36) * rad;
        spec += exp(-dot(sp, sp) / (rad * rad * 0.018)) * inside;
        vec2 sp2 = d - vec2(0.2, -0.32) * rad;
        spec += 0.35 * exp(-dot(sp2, sp2) / (rad * rad * 0.006)) * inside;

        float ig = smoothstep(0.55, 0.98, r) * (1.0 - smoothstep(-0.7, 0.0, d.y / rad));
        inner += ig * 0.5;
        bodyMask = max(bodyMask, inside);
      }
    }

    // ---- liquide ----
    vec2 lp = p + refract * 0.55;
    float f = liquidField(lp + vec2(0.0, t * 0.03), t);

    float caust = pow(smoothstep(0.5, 0.86, f), 3.0);
    float body = smoothstep(0.24, 0.72, f);

    vec3 col = mix(uDeep, uBg, smoothstep(0.18, 0.62, f));
    col = mix(col, uBody, body * 0.55);
    col += uCaustic * caust * 0.75;
    col += uFoam * pow(caust, 2.0) * 0.35;

    col = mix(col, mix(col, uAccent, 0.18), bodyMask * 0.4);
    col += uFoam * rim * 0.55;
    col += uDeep * inner * 0.9;
    col += vec3(1.0) * spec * 0.85;

    // lueur qui suit le curseur
    vec2 gp = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
    vec2 gd = gp - pp * vec2(aspect, 1.0) * 0.7;
    col += uAccent * exp(-dot(gd, gd) * 1.6) * 0.07;

    // vignette : le liquide se fond dans la page sur les bords
    float vig = smoothstep(-0.2, 0.9, length(p * vec2(0.55, 0.8)));
    col = mix(col, uBg, vig * 0.55);
    // fondu vers le haut pour la lisibilité de la navigation
    col = mix(uBg, col, 1.0 - smoothstep(0.2, 1.25, vUv.y));

    gl_FragColor = vec4(col, 1.0);
  }
`

function cssVector(name: string, fallback: [number, number, number]): [number, number, number] {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  const parts = raw.split(/[\s,]+/).map(Number)
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return fallback
  return [parts[0] / 255, parts[1] / 255, parts[2] / 255]
}

function readPalette() {
  const light = document.documentElement.classList.contains("light")
  const bgVec: [number, number, number] = cssVector("--bg", [0.031, 0.035, 0.043])
  if (light) {
    return {
      bg: bgVec,
      deep: [0.73, 0.81, 0.89] as [number, number, number],
      body: [0.89, 0.92, 0.95] as [number, number, number],
      accent: [0.22, 0.36, 0.5] as [number, number, number],
      caustic: [0.98, 0.99, 1] as [number, number, number],
      foam: [1, 1, 1] as [number, number, number],
    }
  }
  const accent = cssVector("--accent", [0.616, 0.725, 0.824])
  return {
    bg: bgVec,
    deep: [0.13, 0.25, 0.36] as [number, number, number],
    body: [0.18, 0.35, 0.5] as [number, number, number],
    accent,
    caustic: [0.68, 0.8, 0.9] as [number, number, number],
    foam: [0.9, 0.95, 0.98] as [number, number, number],
  }
}

function LiquidPlane({ reduced }: { reduced: boolean }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null)
  const pointer = useRef(new THREE.Vector2())
  const { gl } = useThree()

  const uniforms = useMemo(() => {
    const palette = readPalette()
    return {
      uRes: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uScroll: { value: 0 },
      uBg: { value: new THREE.Vector3(...palette.bg) },
      uDeep: { value: new THREE.Vector3(...palette.deep) },
      uBody: { value: new THREE.Vector3(...palette.body) },
      uAccent: { value: new THREE.Vector3(...palette.accent) },
      uCaustic: { value: new THREE.Vector3(...palette.caustic) },
      uFoam: { value: new THREE.Vector3(...palette.foam) },
    }
  }, [])

  useEffect(() => {
    const sync = () => {
      const palette = readPalette()
      uniforms.uBg.value.set(...palette.bg)
      uniforms.uDeep.value.set(...palette.deep)
      uniforms.uBody.value.set(...palette.body)
      uniforms.uAccent.value.set(...palette.accent)
      uniforms.uCaustic.value.set(...palette.caustic)
      uniforms.uFoam.value.set(...palette.foam)
    }
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    return () => observer.disconnect()
  }, [uniforms])

  useFrame((state, delta) => {
    const mat = materialRef.current
    if (!mat) return

    const width = gl.domElement.width
    const height = gl.domElement.height
    if (width > 0 && height > 0) mat.uniforms.uRes.value.set(width, height)

    if (!reduced) {
      mat.uniforms.uTime.value += Math.min(delta, 0.05)
    }
    pointer.current.lerp(new THREE.Vector2(state.pointer.x, state.pointer.y), 0.05)
    mat.uniforms.uPointer.value.copy(pointer.current)
    mat.uniforms.uScroll.value = reduced
      ? 0
      : Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.5)
  })

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        uniforms={uniforms}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  )
}

export default function LiquidScene({ className = "" }: { className?: string }) {
  const reduced = prefersReducedMotion()

  return (
    <div className={`pointer-events-none ${className}`} aria-hidden="true">
      <Canvas
        className="!absolute inset-0"
        flat
        dpr={[1, 1.5]}
        frameloop={reduced ? "demand" : "always"}
        gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
        style={{ pointerEvents: "none" }}
      >
        <LiquidPlane reduced={reduced} />
      </Canvas>
    </div>
  )
}
