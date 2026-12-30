import * as THREE from "three"
import { glslCommun, glslCordons, glslLumiere, glslPose, type Communs } from "./commun.ts"
import { hasard, langues } from "./langues.ts"
import { FILS, PAR_BANDE } from "./mesures.ts"

/** Ruban de `segments` tronçons : x va de 0 à 1 le long du fil, y vaut −1 ou 1 d'un bord à l'autre. */
export function ruban(segments: number) {
  const g = new THREE.InstancedBufferGeometry()
  const p = new Float32Array((segments + 1) * 2 * 3)
  const index = new Uint16Array(segments * 6)
  for (let i = 0; i <= segments; i++) {
    p.set([i / segments, -1, 0, i / segments, 1, 0], i * 6)
    if (i < segments) index.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3], i * 6)
  }
  g.setAttribute("position", new THREE.BufferAttribute(p, 3))
  g.setIndex(new THREE.BufferAttribute(index, 1))
  return g
}

/** Matière d'un brin de coton mercerisé : un cylindre peint, avec ses sillons, ses fibres et ses creux. */
export const glslBrin = /* glsl */ `
varying float vCote, vLong, vTaille, vDehors, vEclat;
varying vec3 vP, vT, vTeinte;
varying vec4 vClip;

vec3 brin(out vec3 V) {
  V = normalize(cameraPosition - vP);
  vec3 T = normalize(vT);
  vec3 S = normalize(cross(T, V));
  vec3 F = cross(S, T);
  float c = clamp(vCote, -1.0, 1.0);
  float detail = smoothstep(4.0, 13.0, vTaille);
  float angle = asin(c * 0.98);

  // deux fils retors : un sillon oblique qui court autour du brin
  float phase = angle + vLong * 38.0;
  float sillon = abs(cos(phase));
  float pente = -sin(phase) * sign(cos(phase));
  // fibres
  float biais = phase * 1.0;
  float fibre = 0.6 * bruit(vec2(biais * 9.0, vLong * 9.0 - angle * 1.6)) + 0.4 * bruit(vec2(biais * 23.0, vLong * 17.0 - angle * 3.0));
  float fin = smoothstep(12.0, 42.0, vTaille);

  float k = c + detail * pente * 0.34 + fin * (fibre - 0.5) * 0.85;
  k = clamp(k, -0.99, 0.99);
  vec3 N = normalize(S * k + F * sqrt(1.0 - k * k) + T * detail * pente * 0.30);
  float creux = mix(0.22, 1.0, smoothstep(1.02, 0.40, abs(c)));
  creux *= mix(1.0, mix(0.42, 1.0, smoothstep(0.0, 0.55, sillon)), detail);
  creux *= mix(0.20, 1.0, vDehors) * mix(1.0, 0.45 + 1.1 * fibre, max(fin, detail * 0.3));
  vec3 Tf = normalize(T + S * 0.30 * detail);
  return eclairer(vP, N, Tf, V, vTeinte, 0.42, creux);
}
`

const sommets = /* glsl */ `
${glslCommun}
${glslCordons}
attribute float aFil;
attribute vec3 aTeinte;
uniform vec2 uPlage;
uniform float uDensite;
varying float vCote, vLong, vTaille, vDehors, vEclat, vBout;
varying vec3 vP, vT, vTeinte;
varying vec4 vClip;

const float EVENTAIL = 3.0;
const float RAYON = 0.0255;

float filY(float i) { return 96.0 * PAS - (24.5 + i) * PAS; }

/** La foule : les fils pairs montent, les impairs descendent, puis ils échangent. */
float foule(float i, float f) {
  float sens = mod(i, 2.0) < 0.5 ? 1.0 : -1.0;
  float bat = clamp(sin(uTemps * 1.7) * 2.6, -1.0, 1.0);
  return sens * bat * 0.13 * smoothstep(0.0, 0.18, f) * (1.0 - smoothstep(0.18, 0.95, f));
}

vec3 centre(float i, float c, float x, out float dehors) {
  float k = i - c * 12.0;
  float toron = floor(k / 4.0), m = k - toron * 4.0;
  vec3 A, T, N, B;
  // devant le métier, chaque brin file tout droit vers le point où le cordon s'ouvre
  float f = clamp((x - uFront) / EVENTAIL, 0.0, 1.0);
  float xc = max(x, uFront + EVENTAIL);
  repere(c, xc, A, T, N, B);
  float a1 = 6.8 * xc + toron * 2.0944 + c * 1.7;
  float a2 = -1.6 * xc + m * 1.5708;
  // l'extrémité libre s'effiloche
  float libre = 1.0 - smoothstep(0.985, 1.0, uEntree[int(c + 0.5)]);
  float defait = libre * exp(-max(bout(c) - x, 0.0) * 2.6);
  vec2 o = 0.066 * vec2(cos(a1), sin(a1)) * (1.0 + 2.2 * defait) + 0.033 * vec2(cos(a2), sin(a2)) * (1.0 + 3.5 * defait);
  vec3 dir = N * o.x + B * o.y;
  vec3 V = normalize(cameraPosition - A);
  dehors = clamp(0.5 + 0.5 * dot(normalize(dir), V), 0.0, 1.0) * smoothstep(0.034, 0.088, length(o));

  vec3 P = mix(vec3(uFront, filY(i), 0.0), A + dir, f);
  P.z += foule(i, f);
  dehors = mix(1.0, dehors, smoothstep(0.55, 1.0, f));
  return P;
}

void main() {
  float c = floor(aFil / 12.0 + 0.001);
  float x0 = clamp(uFront - 0.05, uPlage.x, uPlage.y);
  float x = mix(x0, uPlage.y, pow(position.x, uDensite));
  float inutile;
  vec3 P = centre(aFil, c, x, vDehors);
  vec3 T = normalize(centre(aFil, c, x + 0.012, inutile) - P);
  vec3 V = cameraPosition - P;
  float dist = length(V);
  vec3 S = normalize(cross(T, V / dist));
  vBout = bout(c) - x;
  float r = RAYON * smoothstep(0.0, 0.3, vBout + 0.05);
  float mini = dist * uPixel * 0.62;
  float large = max(r, mini);
  vec3 Q = P + S * position.y * large;
  vEclat = min(1.0, r / large);
  vTaille = 2.0 * r / (dist * uPixel);
  vCote = position.y;
  vLong = x + aFil * 0.37;
  vP = Q;
  vT = T;
  vec2 v = parole(c, x);
  vTeinte = aTeinte * (1.0 + 0.55 * uVoix * v.x);
  gl_Position = projectionMatrix * viewMatrix * vec4(Q, 1.0);
  vClip = gl_Position;
}
`

const fragments = /* glsl */ `
${glslCommun}
${glslLumiere}
${glslBrin}
varying float vBout;
void main() {
  if (vBout < 0.0 || vP.x < uFront - 0.045) discard;
  vec3 V;
  vec3 c = brin(V) * vEclat;
  float loin = length(cameraPosition - vP);
  c *= exp(-max(loin - 13.0, 0.0) * 0.07);
  gl_FragColor = vec4(c * ombreTexte(vClip), 1.0);
}
`

/** Une teinte par fil : celle de la langue, avec l'irrégularité d'un bain de teinture. */
export function teintesFils() {
  const t = new Float32Array(FILS * 3)
  const tirage = hasard(4021)
  const couleur = new THREE.Color()
  for (let i = 0; i < FILS; i++) {
    couleur.set(langues[Math.floor(i / PAR_BANDE)].couleur).multiplyScalar(0.86 + tirage() * 0.24)
    couleur.toArray(t, i * 3)
  }
  return t
}

/** Les cent quarante-quatre brins : douze par cordon, torsadés, qui s'ouvrent en éventail devant le métier. */
export function creerFils(communs: Communs, tier: "high" | "low") {
  const geometrie = ruban(tier === "high" ? 340 : 150)
  geometrie.setAttribute("aFil", new THREE.InstancedBufferAttribute(Float32Array.from({ length: FILS }, (_, i) => i), 1))
  geometrie.setAttribute("aTeinte", new THREE.InstancedBufferAttribute(teintesFils(), 3))
  geometrie.instanceCount = FILS
  const materiau = new THREE.ShaderMaterial({
    uniforms: { ...communs, uPlage: { value: new THREE.Vector2(-10, 10) }, uDensite: { value: 1 } },
    vertexShader: sommets,
    fragmentShader: fragments,
    side: THREE.DoubleSide,
  })
  const objet = new THREE.Mesh(geometrie, materiau)
  objet.frustumCulled = false
  return { objet, materiau }
}

const sommetsFranges = /* glsl */ `
${glslCommun}
${glslPose}
attribute float aFil;
attribute vec3 aTeinte;
varying float vCote, vLong, vTaille, vDehors, vEclat;
varying vec3 vP, vT, vTeinte;
varying vec4 vClip;
uniform float uFranges;

/** Une frange : quatre fils noués, qui pendent au bord coupé et tombent sous leur poids. */
vec3 frange(float i, float cote, float t) {
  float g = floor(i / 4.0), m = i - g * 4.0;
  float y = 96.0 * PAS - (24.5 + i) * PAS;
  float yg = 96.0 * PAS - (26.0 + g * 4.0) * PAS;
  vec3 R = etoffe(vec2(cote * 0.004, y));
  vec3 Rg = etoffe(vec2(cote * 0.004, yg));
  vec3 D = normalize(Rg - etoffe(vec2(cote * 0.12, yg)));
  float n = hasard(g + cote * 31.0);
  float l = uFranges * (0.62 + 0.16 * n) * smoothstep(0.03, 0.30, ouverture(yg));
  float sway = 0.10 * sin(uTemps * 1.3 + g * 0.35 + cote) + 0.05 * sin(uTemps * 2.3 + g * 0.8) - 0.5 * uVitesse * cote;
  float sortie = (1.0 - exp(-3.2 * t)) / 3.2;
  vec3 A = Rg + D * l * (sortie * 1.25 + sway * t * t) + vec3(0.0, -1.0, 0.0) * l * (t - sortie) * 1.35;
  float noue = smoothstep(0.02, 0.24, t);
  float a = t * 17.0 + m * 1.5708 + n * 6.0;
  float e = 0.030 * (1.0 + 1.3 * smoothstep(0.72, 1.0, t)) * (1.0 - 0.35 * exp(-pow((t - 0.25) / 0.05, 2.0)));
  vec3 O = vec3(cos(a) * 0.6, 0.0, sin(a)) * e + vec3(cos(a) * e * 0.5 * abs(D.y), 0.0, 0.0);
  return mix(R + D * l * t, A + O, noue);
}

void main() {
  float cote = aFil < 144.0 ? -1.0 : 1.0;
  float i = mod(aFil, 144.0);
  float t = position.x;
  vec3 P = frange(i, cote, t);
  vec3 T = normalize(frange(i, cote, t + 0.02) - P);
  vec3 V = cameraPosition - P;
  float dist = length(V);
  vec3 S = normalize(cross(T, V / dist));
  float noeud = exp(-pow((t - 0.25) / 0.035, 2.0));
  float r = 0.0225 * (1.0 + 0.7 * noeud) * smoothstep(0.03, 0.10, ouverture(96.0 * PAS - (24.5 + i) * PAS));
  float large = r > 0.0 ? max(r, dist * uPixel * 0.62) : 0.0;
  vec3 Q = P + S * position.y * large;
  vEclat = 1.0;
  vDehors = 0.85;
  vTaille = 2.0 * r / (dist * uPixel);
  vCote = position.y;
  vLong = t * 0.8 + i * 0.37;
  vP = Q;
  vT = T;
  vTeinte = aTeinte;
  gl_Position = projectionMatrix * viewMatrix * vec4(Q, 1.0);
  vClip = gl_Position;
}
`

const fragmentsFranges = /* glsl */ `
${glslCommun}
${glslLumiere}
${glslBrin}
void main() {
  vec3 V;
  vec3 c = brin(V);
  // à contre-jour, la lueur traverse le coton
  c += uPorte * LUEUR * (vTeinte + 0.15) * 0.55 * exp(-abs(vP.x) * 0.45);
  gl_FragColor = vec4(c * ombreTexte(vClip), 1.0);
}
`

/** Les franges des deux bords, une fois l'étoffe fendue. */
export function creerFranges(communs: Communs, tier: "high" | "low") {
  const geometrie = ruban(tier === "high" ? 18 : 11)
  const teintes = teintesFils()
  const doubles = new Float32Array(teintes.length * 2)
  doubles.set(teintes)
  doubles.set(teintes, teintes.length)
  geometrie.setAttribute("aFil", new THREE.InstancedBufferAttribute(Float32Array.from({ length: FILS * 2 }, (_, i) => i), 1))
  geometrie.setAttribute("aTeinte", new THREE.InstancedBufferAttribute(doubles, 3))
  geometrie.instanceCount = FILS * 2
  const materiau = new THREE.ShaderMaterial({
    uniforms: { ...communs, uFranges: { value: 0 } },
    vertexShader: sommetsFranges,
    fragmentShader: fragmentsFranges,
    side: THREE.DoubleSide,
  })
  const objet = new THREE.Mesh(geometrie, materiau)
  objet.frustumCulled = false
  return { objet, materiau }
}
