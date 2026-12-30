import * as THREE from "three"
import { glslCommun, glslLumiere, type Communs } from "./commun.ts"
import { ruban } from "./fils.ts"
import { hasard } from "./langues.ts"

/** Sortes de traits lumineux : dent du peigne, montant, halo, navette. */
const DENT = 0
const MONTANT = 1
const HALO = 2
const NAVETTE = 3

const sommets = /* glsl */ `
${glslCommun}
attribute vec2 aTrait;   // sorte, place
varying vec2 vUv;
varying float vSorte, vPlace;
varying vec4 vClip;
void main() {
  float sorte = aTrait.x, place = aTrait.y;
  float bat = 0.10 * pow(max(0.0, sin(uTemps * 1.7 + 0.9)), 6.0);
  float x = uFront + 0.17 - bat;
  vec3 A, B;
  float l;
  if (sorte < 0.5) {
    A = vec3(x, place, -0.15);
    B = vec3(x, place, 0.15);
    l = 0.0045;
  } else if (sorte < 1.5) {
    A = vec3(x, -5.6, 0.15 * place);
    B = vec3(x, 5.6, 0.15 * place);
    l = 0.011;
  } else if (sorte < 2.5) {
    A = vec3(x, -6.5, 0.0);
    B = vec3(x, 6.5, 0.0);
    l = 1.5;
  } else {
    float y = 5.2 * sin(uTemps * 1.7 + 0.35);
    A = vec3(x + 0.38, y - 0.5, 0.0);
    B = vec3(x + 0.38, y + 0.5, 0.0);
    l = 0.075;
  }
  vec3 P = mix(A, B, position.x);
  vec3 V = cameraPosition - P;
  float dist = length(V);
  vec3 S = normalize(cross(normalize(B - A), V));
  P += S * position.y * max(l, dist * uPixel * 0.7);
  vUv = vec2(position.x, position.y);
  vSorte = sorte;
  vPlace = place;
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
  vClip = gl_Position;
}
`

const fragments = /* glsl */ `
${glslCommun}
${glslLumiere}
varying vec2 vUv;
varying float vSorte, vPlace;
varying vec4 vClip;
void main() {
  vec3 or = vec3(1.0, 0.74, 0.34);
  vec3 c;
  if (vSorte < 0.5) {
    float onde = 0.55 + 0.45 * sin(vPlace * 2.1 - uTemps * 3.4);
    c = mix(or, vec3(1.0, 0.93, 0.78), 0.5) * (0.10 + 0.75 * onde * onde * onde) * smoothstep(0.0, 0.15, vUv.x) * (1.0 - smoothstep(0.85, 1.0, vUv.x));
  } else if (vSorte < 1.5) {
    c = vec3(1.0, 0.90, 0.70) * 1.5 * (1.0 - vUv.y * vUv.y);
  } else if (vSorte < 2.5) {
    float g = exp(-vUv.y * vUv.y * 9.0) - exp(-9.0);
    float fin = exp(-vUv.y * vUv.y * 260.0);
    c = or * (0.085 * g + 0.20 * fin);
  } else {
    float n = max(0.0, 1.0 - abs(vUv.x * 2.0 - 1.0) - vUv.y * vUv.y * 0.5);
    c = vec3(1.0, 0.92, 0.74) * smoothstep(0.0, 0.5, n) * 2.2;
  }
  gl_FragColor = vec4(c * uMetier * ombreTexte(vClip), 1.0);
}
`

/** Le métier : un peigne de lumière que traversent les fils, et une navette qui passe entre eux. */
export function creerMetier(communs: Communs, tier: "high" | "low") {
  const traits: number[] = [HALO, 0, MONTANT, -1, MONTANT, 1, NAVETTE, 0]
  const dents = tier === "high" ? 145 : 73
  for (let i = 0; i < dents; i++) traits.push(DENT, 4 - (8 * i) / (dents - 1))
  const geometrie = ruban(1)
  geometrie.setAttribute("aTrait", new THREE.InstancedBufferAttribute(new Float32Array(traits), 2))
  geometrie.instanceCount = traits.length / 2
  const materiau = new THREE.ShaderMaterial({
    uniforms: { ...communs },
    vertexShader: sommets,
    fragmentShader: fragments,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const objet = new THREE.Mesh(geometrie, materiau)
  objet.frustumCulled = false
  objet.renderOrder = 4
  return { objet, materiau }
}

/** Peluches de coton en suspension dans la lumière. */
export function creerPeluches(communs: Communs, tier: "high" | "low") {
  const nombre = tier === "high" ? 260 : 90
  const tirage = hasard(77)
  const position = new Float32Array(nombre * 3)
  const taille = new Float32Array(nombre)
  for (let i = 0; i < nombre; i++) {
    position.set([-10 + tirage() * 20, -5 + tirage() * 10, -1.5 + tirage() * 6], i * 3)
    taille[i] = 0.35 + tirage() ** 3 * 1.4
  }
  const geometrie = new THREE.BufferGeometry()
  geometrie.setAttribute("position", new THREE.BufferAttribute(position, 3))
  geometrie.setAttribute("aTaille", new THREE.BufferAttribute(taille, 1))
  const materiau = new THREE.ShaderMaterial({
    uniforms: { ...communs },
    vertexShader: /* glsl */ `
      ${glslCommun}
      attribute float aTaille;
      varying float vForce;
      varying vec4 vClip;
      varying vec3 vP;
      void main() {
        vec3 P = position;
        P.x += 0.5 * sin(uTemps * 0.11 + position.y * 3.0) + uVitesse * 0.4;
        P.y += 0.4 * sin(uTemps * 0.17 + position.x * 2.0);
        P.z += 0.3 * cos(uTemps * 0.13 + position.y * 2.0);
        vP = P;
        vec4 m = viewMatrix * vec4(P, 1.0);
        float d = max(-m.z, 0.2);
        gl_PointSize = clamp(aTaille * 0.034 / (d * uPixel), 1.0, 26.0);
        vForce = smoothstep(0.6, 2.2, d) * (0.4 + 0.6 * sin(uTemps * 0.5 + aTaille * 90.0));
        gl_Position = projectionMatrix * m;
        vClip = gl_Position;
      }
    `,
    fragmentShader: /* glsl */ `
      ${glslCommun}
      ${glslLumiere}
      varying float vForce;
      varying vec4 vClip;
      varying vec3 vP;
      void main() {
        vec2 e = gl_PointCoord - 0.5;
        float a = smoothstep(0.5, 0.05, length(e));
        float m = vP.x - uFront;
        vec3 c = vec3(0.30, 0.42, 0.36) * 0.35 * uAmbiance;
        c += vec3(1.0, 0.78, 0.42) * uMetier * 1.4 / (1.0 + 2.2 * m * m);
        c += LUEUR * uPorte * 1.8 / (1.0 + 0.30 * dot(vP.xy, vP.xy));
        gl_FragColor = vec4(c * a * max(vForce, 0.0) * 0.55 * ombreTexte(vClip), 1.0);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const objet = new THREE.Points(geometrie, materiau)
  objet.frustumCulled = false
  objet.renderOrder = 6
  return { objet, materiau }
}
