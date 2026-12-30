import * as THREE from "three"
import { GLSL_BASE, LAMPES, type Uniformes } from "./lumiere"
import { tirage } from "./physique"

/** La salle : le noir, les lampes suspendues, la poussière dans la lumière, la craie de l'impact. */
export function creerSalle(U: Uniformes, haut: boolean) {
  const groupe = new THREE.Group()
  const aLiberer: { dispose(): void }[] = []
  const ajouter = (g: THREE.BufferGeometry, m: THREE.Material, ordre: number, points = false) => {
    const o = points ? new THREE.Points(g, m) : new THREE.Mesh(g, m)
    o.frustumCulled = false
    o.renderOrder = ordre
    aLiberer.push(g, m)
    groupe.add(o)
    return o
  }
  const RETRAIT = /* glsl */ `
    float retrait(vec3 e) {
      vec2 q = e.xy / e.z;
      return mix(1.0, mix(0.05, 1.0, mix(smoothstep(-0.7, 0.34, q.x), smoothstep(-0.75, 0.1, q.y), uHaut)), uCalme);
    }
  `

  ajouter(
    new THREE.SphereGeometry(500, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { ...U },
      vertexShader: /* glsl */ `
        varying vec3 vD, vE;
        void main() {
          vD = position;
          gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
          vE = gl_Position.xyw;
        }`,
      fragmentShader: /* glsl */ `
        ${GLSL_BASE}
        ${RETRAIT}
        varying vec3 vD, vE;
        void main() {
          vec3 d = normalize(vD);
          float f = clamp(uFond / 7.0, 0.0, 1.0);
          vec3 c = vec3(0.0022, 0.0042, 0.0062) + vec3(0.010, 0.017, 0.016) * exp(-abs(d.y) * 9.0) * (0.25 + 0.75 * f);
          // La lueur de la porte emplit l'air au fond de l'allée.
          vec2 q = vec2(d.x, d.y * 1.15 - 0.01) / max(-d.z, 0.05);
          float r = length(q);
          c += (LUEUR * exp(-r * 10.0) * 0.6 + vec3(1.0, 0.30, 0.07) * exp(-r * r * 260.0) * 1.5 + LUEUR * exp(-r * 3.6) * 0.022) * uPorte * step(d.z, 0.0);
          gl_FragColor = vec4(c * retrait(vE), 1.0);
        }`,
    }),
    -10,
  )

  // Lampes : un seul rectangle lumineux par lampe, aux bords fondus par l'objectif, et son halo.
  const places: number[] = []
  for (let i = -3; i <= 3; i++) for (let k = -6; k <= 0; k++) places.push(i * LAMPES.maille[0], LAMPES.origine + k * LAMPES.maille[1], Math.abs(i))
  const lampeG = () => {
    const g = new THREE.InstancedBufferGeometry()
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    g.setAttribute("aL", new THREE.InstancedBufferAttribute(new Float32Array(places), 3))
    g.instanceCount = places.length / 3
    return g
  }
  const additif = {
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    side: THREE.DoubleSide,
    uniforms: { ...U },
  } as const
  const FORCE = /* glsl */ `
    float force(vec3 l, vec3 c) {
      float f = l.z > 0.5 ? uFond * 0.8 : l.y > -20.0 ? uPuissance.y : l.y > -80.0 ? uPuissance.z : uFond;
      return f * smoothstep(0.4, 4.0, f) * exp(-distance(c, cameraPosition) * 0.0085);
    }
  `
  ajouter(
    lampeG(),
    new THREE.ShaderMaterial({
      ...additif,
      vertexShader: /* glsl */ `
        ${GLSL_BASE}
        attribute vec3 aL;
        varying vec2 vL, vW;
        varying vec3 vE;
        varying float vF;
        ${FORCE}
        void main() {
          vec3 c = vec3(aL.x - uVent * sin(uTemps * 0.9 + floor((aL.y + 6.0) / 56.0 + 0.5) * 1.7 + aL.x / 84.0 * 2.3) * 0.7, HL, aL.y);
          vec3 v = c - cameraPosition;
          float d = length(v);
          float k = flouA(d) + uPixel * d;
          vW = vec2(k, k * d / max(v.y, 1.0));
          vec2 l = position.xy * (LAMPE + vW * 1.5 + 0.6);
          vL = l;
          vF = force(aL, c);
          gl_Position = projectionMatrix * viewMatrix * vec4(c + vec3(l.x, 0.0, l.y), 1.0);
          vE = gl_Position.xyw;
        }`,
      fragmentShader: /* glsl */ `
        ${GLSL_BASE}
        ${RETRAIT}
        varying vec2 vL, vW;
        varying vec3 vE;
        varying float vF;
        void main() {
          vec2 m = smoothstep(LAMPE + vW, LAMPE - vW, abs(vL));
          vec2 b = smoothstep(LAMPE + 0.35 + vW, LAMPE + 0.35 - vW, abs(vL));
          float lum = m.x * m.y;
          vec3 c = CHAUD * lum * (0.8 + 0.2 * cos(vL.x * 0.58)) + OR * max(b.x * b.y - lum, 0.0) * 0.06;
          gl_FragColor = vec4(c * vF * retrait(vE), 1.0);
        }`,
    }),
    1,
  )
  ajouter(
    lampeG(),
    new THREE.ShaderMaterial({
      ...additif,
      vertexShader: /* glsl */ `
        ${GLSL_BASE}
        attribute vec3 aL;
        varying vec2 vL;
        varying vec3 vE;
        varying float vF, vW;
        ${FORCE}
        void main() {
          vec3 c = vec3(aL.x, HL - 7.0, aL.y);
          vec3 v = c - cameraPosition;
          vec3 cote = normalize(vec3(-v.z, 0.0, v.x));
          vW = (2.3 * abs(v.z) + 21.0 * abs(v.x)) / length(v.xz);
          vL = position.xy * vec2(vW + 15.0, 19.0);
          vF = force(aL, c) * smoothstep(20.0, 60.0, length(v.xz));
          gl_Position = projectionMatrix * viewMatrix * vec4(c + cote * vL.x + vec3(0.0, vL.y, 0.0), 1.0);
          vE = gl_Position.xyw;
        }`,
      fragmentShader: /* glsl */ `
        ${GLSL_BASE}
        ${RETRAIT}
        varying vec2 vL;
        varying vec3 vE;
        varying float vF, vW;
        void main() {
          float y = 7.0 - vL.y;
          float faisceau = step(0.0, y) * exp(-y * 0.16) * exp(-pow(max(abs(vL.x) - vW + 1.5, 0.0) / (1.5 + 0.42 * max(y, 0.0)), 2.0)) * 0.010;
          vec2 h = vec2(max(abs(vL.x) - vW, 0.0), y);
          float halo = exp(-length(h) * 0.42) * 0.028;
          vec2 bord = smoothstep(vec2(vW + 15.0, 19.0), vec2(vW + 5.0, 10.0), abs(vL));
          gl_FragColor = vec4(CHAUD * (faisceau + halo) * bord.x * bord.y * vF * retrait(vE), 1.0);
        }`,
    }),
    2,
  )

  // Poussière : la première partie flotte toujours, la seconde est la craie chassée par l'impact.
  const nAir = haut ? 260 : 110
  const nCraie = haut ? 1500 : 420
  const alea = tirage(8)
  const germe = new Float32Array((nAir + nCraie) * 4)
  const genre = new Float32Array(nAir + nCraie)
  for (let i = 0; i < nAir + nCraie; i++) {
    germe.set([alea(), alea(), alea(), alea()], i * 4)
    genre[i] = i < nAir ? 0 : 1
  }
  const gP = new THREE.BufferGeometry()
  gP.setAttribute("position", new THREE.BufferAttribute(new Float32Array((nAir + nCraie) * 3), 3))
  gP.setAttribute("aG", new THREE.BufferAttribute(germe, 4))
  gP.setAttribute("aT", new THREE.BufferAttribute(genre, 1))
  const uCraie = { value: new THREE.Vector4() }
  const uTaille = { value: 1 }
  ajouter(
    gP,
    new THREE.ShaderMaterial({
      ...additif,
      uniforms: { ...U, uCraie, uTaille },
      vertexShader: /* glsl */ `
        ${GLSL_BASE}
        ${RETRAIT}
        attribute vec4 aG;
        attribute float aT;
        uniform vec4 uCraie;
        uniform float uTaille;
        varying vec3 vC;
        void main() {
          vec3 p;
          float r, a;
          if (aT < 0.5) {
            vec3 b = vec3(60.0, 11.0, 60.0);
            p = (aG.xyz - 0.5) * b + vec3(sin(uTemps * 0.13 + aG.w * 40.0), sin(uTemps * 0.09 + aG.x * 50.0) * 0.6, uTemps * 0.10 + cos(uTemps * 0.11 + aG.y * 40.0));
            p = mod(p - cameraPosition + 0.5 * b, b) - 0.5 * b + cameraPosition;
            p.y = 0.3 + mod(p.y, 11.0);
            r = 0.012 + 0.02 * aG.w * aG.w;
            a = 0.10;
          } else {
            float s = uCraie.w, an = aG.x * 6.28318;
            float portee = (1.5 + 19.0 * aG.y * aG.y) * (1.0 - exp(-3.2 * s));
            float monte = mix(0.25, 5.5, pow(aG.z, 2.5)) * (1.0 - exp(-2.6 * s));
            p = uCraie.xyz + vec3(cos(an) * portee, monte - 0.5 * s * s, sin(an) * portee);
            p += 0.7 * s * vec3(sin(aG.w * 60.0 + s * 3.0 + uTemps * 0.2), sin(aG.y * 70.0 + uTemps * 0.17) * 0.5, cos(aG.z * 50.0 + s * 2.0));
            p.y = max(p.y, 0.03);
            r = 0.009 + 0.030 * pow(aG.w, 6.0);
            a = s > 0.0 ? 0.55 * exp(-1.5 * s) * smoothstep(0.0, 0.04, s) : 0.0;
          }
          vec4 q = viewMatrix * vec4(p, 1.0);
          float d = max(-q.z, 0.2);
          float net = r / d, flou = flouA(d) * 0.75 / d, px = uPixel;
          float t = net + flou + px * 0.5;
          float zone = exp(-pow(p.x / 17.0, 2.0)) * (uPuissance.y * exp(-pow((p.z - 2.0) / 17.0, 2.0)) + uPuissance.z * exp(-pow((p.z + 40.0) / 34.0, 2.0)));
          vec3 lum = mix(CHAUD, vec3(0.75, 0.95, 0.95), aT * 0.5) * zone * 0.09;
          lum += LUEUR * uPorte * 1.6;
          gl_Position = projectionMatrix * q;
          vC = lum * a * (net * net) / (t * t) * 6.0 * retrait(gl_Position.xyw) * smoothstep(0.5, 2.5, d);
          vC = min(vC, vec3(2.0));
          gl_PointSize = min(2.0 * t / px * uTaille, 70.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vC;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(vC * smoothstep(1.0, 0.55, r), 1.0);
        }`,
    }),
    20,
    true,
  )

  // Le nuage de craie, éclairé à contre-jour.
  const gN = new THREE.InstancedBufferGeometry()
  gN.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  gN.setIndex([0, 1, 2, 0, 2, 3])
  const nuages = haut ? 22 : 10
  gN.setAttribute("aG", new THREE.InstancedBufferAttribute(Float32Array.from({ length: nuages * 4 }, alea), 4))
  gN.instanceCount = nuages
  ajouter(
    gN,
    new THREE.ShaderMaterial({
      ...additif,
      uniforms: { ...U, uCraie },
      vertexShader: /* glsl */ `
        ${GLSL_BASE}
        attribute vec4 aG;
        uniform vec4 uCraie;
        varying vec2 vU;
        varying vec3 vE;
        varying vec2 vS;
        void main() {
          float s = uCraie.w, an = aG.x * 6.28318;
          float portee = (0.5 + 6.5 * aG.y) * (1.0 - exp(-2.8 * s));
          vec3 c = uCraie.xyz + vec3(cos(an) * portee, 0.6 + (0.4 + 2.8 * aG.z) * (1.0 - exp(-2.2 * s)), sin(an) * portee);
          float t = 0.9 + (2.2 + 3.5 * aG.w) * (1.0 - exp(-2.4 * s));
          vU = position.xy;
          vS = vec2(s > 0.0 ? smoothstep(0.0, 0.05, s) * exp(-2.3 * s) : 0.0, aG.w * 20.0);
          vec4 q = viewMatrix * vec4(c, 1.0);
          q.xy += position.xy * t;
          gl_Position = projectionMatrix * q;
          vE = gl_Position.xyw;
        }`,
      fragmentShader: /* glsl */ `
        ${GLSL_BASE}
        ${RETRAIT}
        varying vec2 vU, vS;
        varying vec3 vE;
        float hach(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float bruit(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hach(i), hach(i + vec2(1, 0)), f.x), mix(hach(i + vec2(0, 1)), hach(i + 1.0), f.x), f.y);
        }
        void main() {
          float r = length(vU);
          vec2 q = vU * 1.7 + vS.y;
          float n = 0.55 * bruit(q + uTemps * 0.03) + 0.3 * bruit(q * 2.3) + 0.15 * bruit(q * 5.1);
          float a = smoothstep(1.0, 0.1, r) * smoothstep(0.28, 0.85, n);
          gl_FragColor = vec4(vec3(0.72, 0.80, 0.76) * a * vS.x * 0.030 * uPuissance.y * retrait(vE), 1.0);
        }`,
    }),
    19,
  )
  return { groupe, uCraie, uTaille, liberer: () => aLiberer.forEach((o) => o.dispose()) }
}
