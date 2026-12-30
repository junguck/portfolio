import * as THREE from "three"
import { NB } from "./physique"

/**
 * Une seule lumière pour toutes les matières. La salle est décrite par des formules (lampes, tapis, bandes, billes,
 * porte) : chaque surface lance son rayon réfléchi dans cette description, d'où des reflets justes, avec parallaxe.
 */
export function creerUniformes() {
  const v4 = () => Array.from({ length: NB }, () => new THREE.Vector4())
  return {
    uBille: { value: v4() },
    uTour: { value: v4() },
    /** Déplacement pendant la pose (xyz), flou de mise au point (w). */
    uMouv: { value: v4() },
    uTeinte: { value: TEINTES },
    uChiffres: { value: null as THREE.Texture | null },
    uEclair: { value: null as THREE.Texture | null },
    uOmbre: { value: null as THREE.Texture | null },
    uGrain: { value: null as THREE.Texture | null },
    uPuissance: { value: new THREE.Vector3() },
    uFond: { value: 0 },
    uPorte: { value: 0 },
    uPoche: { value: 0 },
    uCalme: { value: 0 },
    uHaut: { value: 0 },
    uTemps: { value: 0 },
    uPixel: { value: 0.001 },
    /** Ouverture de l'objectif, distance de mise au point. */
    uOptique: { value: new THREE.Vector2(0.07, 10) },
    /** Centre, rayon et force de l'onde de choc. */
    uOnde: { value: new THREE.Vector4() },
    uVent: { value: 0 },
  }
}
export type Uniformes = ReturnType<typeof creerUniformes>

const lin = (hex: string) => {
  const c = new THREE.Color(hex)
  return new THREE.Vector3(c.r, c.g, c.b)
}
const COULEURS = ["#F5C21B", "#0E46A8", "#D3151F", "#4C2487", "#F0641A", "#0A7A40", "#7C1220"]
const TEINTES = [lin("#F3ECDD"), ...COULEURS.map(lin), lin("#0B0B0D"), ...COULEURS.map(lin)]

export const LAMPES = { hauteur: 26, maille: [84, 56] as const, origine: -6 }
/** Rectangle du tapis couvert par les cartes de lumière. */
export const CARTE = { x: -26, z: -70, l: 52, h: 96 }

export const GLSL_BASE = /* glsl */ `
#define NB ${NB}
const float HL = 26.0;
const vec2 MAILLE = vec2(84.0, 56.0);
const vec2 LAMPE = vec2(2.3, 21.0);
const vec3 CHAUD = vec3(1.0, 0.88, 0.71);
const vec3 TAPIS = vec3(0.0065, 0.1912, 0.1046);
const vec3 OR = vec3(1.0, 0.72, 0.30);
const vec3 LUEUR = vec3(1.0, 0.083, 0.007);
const vec3 IVOIRE = vec3(0.86, 0.81, 0.69);
const vec3 POCHE = vec3(23.75, -22.2, 2.25);
uniform vec4 uBille[NB];
uniform vec4 uTour[NB];
uniform vec4 uMouv[NB];
uniform vec3 uPuissance;
uniform float uFond, uPorte, uPoche, uCalme, uHaut, uTemps, uPixel, uVent;
uniform vec2 uOptique;
uniform vec4 uOnde;
float flouA(float d) { return uOptique.x * abs(d / uOptique.y - 1.0); }
`

export const GLSL_LUMIERE = /* glsl */ `
uniform sampler2D uEclair, uOmbre, uChiffres;
uniform vec3 uTeinte[NB];

vec3 tourInverse(vec4 q, vec3 v) { return v + 2.0 * cross(-q.xyz, cross(-q.xyz, v) + q.w * v); }

/** Part de [−a, a] vue par une fenêtre de demi-largeur w : filtre exact des arêtes. */
float bande(float x, float a, float w) {
  w = max(w, 1e-3);
  return clamp((min(x + w, a) - max(x - w, -a)) / (2.0 * w), 0.0, 1.0);
}

float puissance(vec2 id) {
  if (abs(id.x) > 0.5 || id.y > 1.5) return uFond * (abs(id.x) > 0.5 ? 1.0 : 0.35);
  return id.y > 0.5 ? uPuissance.x : id.y > -0.5 ? uPuissance.y : uPuissance.z;
}

/** Les longues lampes, vues dans un cône autour du rayon. */
vec3 plafond(vec3 ro, vec3 rd, float cone) {
  float ry = max(rd.y, 0.012);
  float t = (HL - ro.y) / ry;
  vec2 q = ro.xz + rd.xz * t;
  vec2 id = floor((q - vec2(0.0, -6.0)) / MAILLE + 0.5);
  vec2 l = q - vec2(0.0, -6.0) - id * MAILLE;
  l.x += uVent * sin(uTemps * 0.9 + id.y * 1.7 + id.x * 2.3) * 0.7;
  vec2 dir = abs(rd.xz);
  vec2 w = t * cone * mix(vec2(1.0), vec2(1.0 / ry), dir * dir / (dot(rd.xz, rd.xz) + 1e-4));
  float m = bande(l.x, LAMPE.x, w.x) * bande(l.y, LAMPE.y, w.y);
  // Diffuseur : plus clair au centre, trois séparateurs fins.
  float profil = 0.8 + 0.2 * cos(clamp(l.x / LAMPE.x, -1.0, 1.0) * 1.57);
  float sep = bande(mod(l.y + 3.5, 7.0) - 3.5, 0.09, w.y) * smoothstep(1.2, 0.2, w.y);
  float halo = exp(-dot(max(abs(l) - LAMPE, 0.0), max(abs(l) - LAMPE, 0.0)) * 0.02) * 0.012;
  float loin = exp(-length(q - ro.xz) * 0.0065) * smoothstep(0.0, 0.03, rd.y);
  return CHAUD * puissance(id) * (m * profil * (1.0 - 0.55 * sep) + halo) * loin;
}

vec2 uvTapis(vec2 p) { return (p - vec2(-26.0, -70.0)) / vec2(52.0, 96.0); }

/** Lumière reçue par le tapis, ombres des billes comprises. */
vec3 recu(vec2 p) {
  vec2 uv = uvTapis(p);
  vec4 e = textureLod(uEclair, uv, 0.0);
  vec4 o = textureLod(uOmbre, uv, 0.0);
  return CHAUD * dot(e.rgb * o.rgb, uPuissance) + LUEUR * e.a * o.a * uPorte;
}

float arche(vec2 q, float w) {
  float d = q.y < 8.0 ? abs(q.x) - 5.0 : length(vec2(q.x, q.y - 8.0)) - 5.0;
  return 1.0 - smoothstep(-w, w, d);
}

/** Tout sauf les billes. */
vec3 decor(vec3 ro, vec3 rd, float cone) {
  vec3 c = vec3(0.0035, 0.0065, 0.0085) * (1.0 + 2.0 * exp(-abs(rd.y) * 8.0));
  if (rd.y > 0.0) c += plafond(ro, rd, cone);
  else {
    float t = max(ro.y, 0.0) / max(-rd.y, 1e-3);
    vec2 q = ro.xz + rd.xz * t;
    float w = t * cone / max(-rd.y, 0.1) + 0.02;
    float dedans = bande(q.x, 22.2, w) * bande(q.y + 22.25, 44.45, w);
    vec3 tapis = TAPIS * recu(q);
    float trou = 1.0 - smoothstep(-w, w, length(q - POCHE.xy) - POCHE.z);
    tapis = mix(tapis, OR * vec3(1.0, 0.75, 0.5) * (0.03 + 0.55 * uPoche), trou);
    c = mix(vec3(0.004, 0.004, 0.003), tapis, max(dedans, trou));
  }
  // Bandes : une fine ligne de feutre et d'or au bord de la table.
  float tx = ((rd.x > 0.0 ? 22.2 : -22.2) - ro.x) / (abs(rd.x) < 1e-3 ? 1e-3 : rd.x);
  float tz = ((rd.z > 0.0 ? 22.2 : -66.7) - ro.z) / (abs(rd.z) < 1e-3 ? 1e-3 : rd.z);
  float tb = min(tx, tz);
  vec3 b = ro + rd * tb;
  float w = tb * cone + 0.02;
  float mur = bande(b.y - 0.8, 0.95, w) * step(0.0, tb);
  vec3 e = recu(clamp(b.xz, vec2(-21.0, -65.0), vec2(21.0, 21.0)));
  vec3 bord = b.y > 1.45 ? OR * e * 0.5 : TAPIS * e * 0.6;
  if (tx < tz && rd.x > 0.0 && abs(b.z - POCHE.y) < 4.4) bord = OR * vec3(1.0, 0.8, 0.55) * (e * 0.35 + 0.5 * uPoche);
  c = mix(c, bord, mur);
  // La porte de lumière, au fond.
  if (uPorte > 0.0 && rd.z < 0.0) {
    float t = (-70.0 - ro.z) / rd.z;
    vec2 q = ro.xy + rd.xy * t;
    float m = arche(q, t * cone + 0.1) * step(0.0, q.y);
    c += mix(LUEUR, vec3(1.0, 0.45, 0.16), 0.25 + 0.5 * smoothstep(5.0, 0.0, abs(q.x))) * m * uPorte * 9.0;
    c += LUEUR * uPorte * 0.35 * exp(-dot(q - vec2(0.0, 4.0), q - vec2(0.0, 4.0)) * 0.004);
  }
  return c;
}

const float RC = 0.40;
const float LB = 0.56;

/** Dessin d'une bille au point m de sa surface. f : demi-largeur du filtre. */
vec3 motif(vec3 m, int i, float f) {
  if (i == 0) {
    vec3 a = abs(m);
    float k = max(a.x, max(a.y, a.z));
    float d = abs(sqrt(max(0.0, 1.0 - k * k)) - 0.125);
    return mix(IVOIRE, vec3(0.62, 0.025, 0.02), 1.0 - smoothstep(0.034 - f, 0.034 + f, d));
  }
  vec3 c = i > 8 ? mix(IVOIRE, uTeinte[i], 1.0 - smoothstep(LB - f, LB + f, abs(m.y))) : uTeinte[i];
  float r = length(m.yz);
  float rond = 1.0 - smoothstep(RC - f, RC + f, r);
  if (rond > 0.0) {
    vec2 uv = clamp(vec2(m.x > 0.0 ? -m.z : m.z, m.y) / (2.0 * RC) + 0.5, 0.01, 0.99);
    vec2 cel = vec2(float(i % 4), float(3 - i / 4));
    float e = textureLod(uChiffres, (cel + uv) * 0.25, max(0.0, log2(f * 2.0 * CELLULE / (2.0 * RC)) - 1.3)).r;
    c = mix(c, mix(IVOIRE, vec3(0.006), e), rond);
  }
  return c;
}

/** Lumière d'or qui sort de la poche. */
vec3 lueurPoche(vec3 P, vec3 N) {
  vec3 G = vec3(POCHE.x, -0.6, POCHE.y) - P;
  float g2 = dot(G, G);
  return OR * vec3(1.0, 0.8, 0.55) * uPoche * max(0.0, dot(N, G) * inversesqrt(g2) + 0.3) * 5.0 / (g2 + 1.5);
}

/** Lumière diffuse reçue par une surface quelconque : lampes, puis renvoi du tapis et des bandes. */
vec3 diffuse(vec3 P, vec3 N) {
  float e = 0.0;
  for (int k = 0; k < 3; k++) {
    float zc = 50.0 - 56.0 * float(k);
    vec3 L = vec3(-P.x, HL - P.y, clamp(P.z, zc - 13.0, zc + 13.0) - P.z);
    float d2 = dot(L, L);
    float id = inversesqrt(d2);
    float n = max(0.0, (dot(N, L) * id + 0.16) / 1.16);
    e += (k == 0 ? uPuissance.x : k == 1 ? uPuissance.y : uPuissance.z) * 42.0 * n * L.y * id / d2;
  }
  vec3 c = CHAUD * e;
  vec2 q = clamp(P.xz + N.xz * 0.9, vec2(-22.0, -66.0), vec2(22.0, 22.0));
  c += TAPIS * recu(q) * (0.55 - 0.55 * N.y) * exp(-max(P.y - 1.0, 0.0) * 0.4);
  if (uPorte > 0.0) {
    vec3 L = vec3(0.0, 5.0, -70.0) - P;
    float d = length(L);
    c += LUEUR * uPorte * max(0.0, (dot(N, L) / d + 0.1) / 1.1) * 42.0 / (d + 6.0);
  }
  return c + lueurPoche(P, N);
}

/** Radiance le long d'un rayon, billes comprises. moi : bille à ignorer, −1 sinon. */
vec3 monde(vec3 ro, vec3 rd, float cone, int moi) {
  vec3 c = decor(ro, rd, cone);
  float tm = 1e5, cm = 0.0;
  int qui = -1;
  for (int j = 0; j < NB; j++) {
    vec3 v = uBille[j].xyz - ro;
    float b = dot(v, rd);
    float dp2 = dot(v, v) - b * b;
    float e = cone * b + 0.004;
    if (j == moi || uBille[j].w < 0.5 || b < 0.0 || dp2 > (1.0 + e) * (1.0 + e)) continue;
    float t = b - sqrt(max(1.0 - dp2, 0.0));
    if (t < tm) { tm = t; qui = j; cm = 1.0 - smoothstep(1.0 - e, 1.0 + e, sqrt(dp2)); }
  }
  if (qui >= 0) {
    vec3 X = ro + rd * tm;
    vec3 n = normalize(X - uBille[qui].xyz);
    vec3 m = tourInverse(uTour[qui], n);
    vec3 col = motif(m, qui, cone * tm + 0.02) * diffuse(X, n);
    vec3 r = reflect(rd, n);
    float F = 0.05 + 0.95 * pow(1.0 - clamp(-dot(rd, n), 0.0, 1.0), 5.0);
    col += (r.y > 0.0 ? plafond(X, r, cone * 3.0 + 0.02) : TAPIS * recu(X.xz + r.xz * X.y / max(-r.y, 0.05))) * F;
    c = mix(c, col, cm);
  }
  return c;
}

/** Air de la salle et retrait de la lumière sous le texte. */
vec3 finir(vec3 c, float d, vec3 ecran) {
  c = mix(c, vec3(0.003, 0.006, 0.0075) + LUEUR * uPorte * 0.012, 1.0 - exp(-d * 0.0045));
  vec2 e = ecran.xy / ecran.z;
  float large = smoothstep(-0.75, 0.32, e.x);
  float haut = smoothstep(-0.5, 0.25, e.y);
  return c * mix(1.0, mix(0.1, 1.0, mix(large, haut, uHaut)), uCalme);
}
`
