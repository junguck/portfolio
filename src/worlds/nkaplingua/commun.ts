import * as THREE from "three"
import { langues, PREMIERE } from "./langues.ts"
import { texturePli, textureVoix } from "./textures.ts"

/** Uniformes partagés par tous les matériaux du monde : on les met à jour une seule fois par image. */
export function creerCommuns() {
  return {
    uTemps: { value: 0 },
    /** Abscisse du métier : à gauche l'étoffe, à droite les fils. */
    uFront: { value: -20 },
    /** Force de la parole, puis de la corde pincée. */
    uVoix: { value: 0 },
    uPince: { value: 0 },
    uVitesse: { value: 0 },
    /** Le pointeur dans le plan des fils : x, y, force. */
    uMain: { value: new THREE.Vector3() },
    /** Entrée de chaque cordon, de 0 à 1. */
    uEntree: { value: new Float32Array(langues.length) },
    uHauteur: { value: Float32Array.from(langues, (l) => l.hauteur) },
    uTeintes: { value: langues.map((l) => new THREE.Color(l.couleur)) },
    uEcart: { value: 0 },
    /** Côté du texte : force de l'ombre, 1 si téléphone (l'ombre vient du bas). */
    uVoile: { value: new THREE.Vector2() },
    uCle: { value: 1 },
    uAmbiance: { value: 1 },
    uMetier: { value: 0 },
    uPorte: { value: 0 },
    /** Taille d'un pixel à une unité de distance. */
    uPixel: { value: 0.001 },
    /** Étoffe : ouverture du rideau, ancre des plis, gonflement, amplitude des ondes. */
    uRideau: { value: 0 },
    uAncre: { value: 6 },
    uGonfle: { value: 0 },
    uSouffle: { value: 1 },
    /** Le mot tissé qui remplace le motif, de 0 à 1. */
    uMot: { value: 0 },
    tVoix: { value: textureVoix() as THREE.Texture },
    tPli: { value: texturePli() as THREE.Texture },
  }
}

export type Communs = ReturnType<typeof creerCommuns>

const flottant = (v: number) => (Number.isInteger(v) ? `${v}.0` : String(v))

export const glslCommun = /* glsl */ `
#define PI 3.14159265359
const float PAS = 1.0 / 18.0;
const float BANDE = 2.0 / 3.0;
const float PREMIERE = ${flottant(PREMIERE)};
uniform float uTemps, uFront, uVoix, uPince, uVitesse, uEcart, uCle, uAmbiance, uMetier, uPorte, uPixel;
uniform float uRideau, uAncre, uGonfle, uSouffle, uMot;
uniform vec2 uVoile;
uniform vec3 uMain;
uniform float uEntree[12];
uniform float uHauteur[12];
uniform vec3 uTeintes[12];
uniform sampler2D tVoix, tPli;

float hasard(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hasard2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bruit(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hasard2(i), hasard2(i + vec2(1, 0)), f.x), mix(hasard2(i + vec2(0, 1)), hasard2(i + vec2(1, 1)), f.x), f.y);
}
float bandeY(float c) { return (5.5 - c) * BANDE; }
`

/** Mouvement des cordons : la corde pincée, la parole qui voyage vers le métier, la main qui frôle. */
export const glslCordons = /* glsl */ `
const float PINCE = 0.13;
float bout(float c) { return mix(-13.0, 17.0, uEntree[int(c + 0.5)]); }

vec2 parole(float c, float x) {
  float s = x + uTemps * 1.35;
  return texture2D(tVoix, vec2(s / 44.0 + c * 0.173, (c + 0.5) / 12.0)).rg;
}

vec2 onde(float c, float x) {
  float h = uHauteur[int(c + 0.5)];
  float s = x + uTemps * 1.35;
  vec2 v = parole(c, x);
  float calme = smoothstep(uFront + 0.4, uFront + 5.0, x);
  // onde plus courte et moins ample quand la voix est aiguë : le cordon ne casse jamais
  float ph = s * h * 6.6;
  // sous les noms, le cordon s'apaise pour qu'on puisse les lire
  float nom = smoothstep(-7.4, -6.2, x) * (1.0 - smoothstep(-3.9, -2.4, x));
  float a = uVoix * calme * (0.05 + v.x) * (1.0 - 0.62 * nom);
  float y = a * 0.125 / (h * h) * (sin(ph) + 0.18 * sin(ph * 0.5 + c));
  float z = a * 0.09 * cos(ph * 0.93 + c * 2.0);
  float seul = step(abs(c - PREMIERE), 0.5);
  y += seul * uPince * PINCE * cos(uTemps * 9.0) * cos((x + 3.9) * 1.15);
  z += seul * uPince * 0.05 * sin(uTemps * 9.0) * cos((x + 3.9) * 1.15);
  vec2 d = vec2(x, bandeY(c)) - uMain.xy;
  float frole = uMain.z * calme * exp(-d.x * d.x * 0.45 - d.y * d.y * 1.3);
  y += frole * 0.13 * sin(x * 7.0 - uTemps * 13.0 + c);
  return vec2(y, z);
}

vec3 axe(float c, float x) {
  vec2 d = onde(c, x);
  float libre = 1.0 - smoothstep(0.985, 1.0, uEntree[int(c + 0.5)]);
  float b = libre * exp(-max(bout(c) - x, 0.0) * 1.1);
  float y = bandeY(c) + d.x - b * b * 0.42 + b * 0.16 * sin(x * 3.2 - uTemps * 2.0 + c);
  float z = uEcart * sin(c * 2.4 + 0.6) + d.y + b * 0.3 * cos(x * 2.6 + c * 2.0);
  return vec3(x, y, z);
}

void repere(float c, float x, out vec3 A, out vec3 T, out vec3 N, out vec3 B) {
  A = axe(c, x);
  T = normalize(axe(c, x + 0.02) - A);
  N = normalize(vec3(-T.y, T.x, 0.0));
  B = cross(T, N);
}
`

/** Lumière du monde : une clé crème en haut à gauche, un contre-jour menthe, le métier, la porte. */
export const glslLumiere = /* glsl */ `
const vec3 LUEUR = vec3(1.0, 0.0823, 0.007);

float ombreTexte(vec4 clip) {
  vec2 e = clip.xy / clip.w;
  float cote = mix(smoothstep(-0.20, 0.17, e.x), 1.0 - smoothstep(-0.16, 0.14, e.y), uVoile.y);
  return 1.0 - uVoile.x * 0.94 * cote;
}

vec3 eclairer(vec3 P, vec3 N, vec3 T, vec3 V, vec3 teinte, float soie, float creux) {
  vec3 L = normalize(vec3(-0.52, 0.62, 0.60));
  float nl = dot(N, L);
  float d = clamp((nl + 0.2) / 1.2, 0.0, 1.0);
  d = mix(d, d * d, 0.55);
  vec3 ciel = mix(vec3(0.012, 0.034, 0.030), vec3(0.075, 0.120, 0.108), N.y * 0.5 + 0.5);
  vec3 c = teinte * (ciel * uAmbiance + vec3(1.55, 1.42, 1.20) * d * uCle) * creux;

  vec3 H = normalize(L + V);
  float th = dot(T, H);
  float reflet = pow(max(1.0 - th * th, 0.0), 42.0) * clamp(nl * 2.5 + 0.35, 0.0, 1.0);
  c += (teinte * 0.8 + 0.06) * vec3(1.0, 0.94, 0.82) * reflet * soie * uCle * creux;

  vec3 L2 = normalize(vec3(0.70, 0.22, -0.60));
  float bord = pow(clamp(1.0 - abs(dot(N, V)), 0.0, 1.0), 2.4) * clamp(dot(N, L2) * 0.6 + 0.55, 0.0, 1.0);
  c += (teinte * 0.7 + 0.04) * vec3(0.55, 1.0, 0.86) * bord * 0.6 * uAmbiance * creux;

  vec2 dm = vec2(uFront + 0.05 - P.x, 0.42 - P.z);
  float m2 = dot(dm, dm);
  vec3 Lm = vec3(dm.x, 0.0, dm.y) / sqrt(m2 + 1e-4);
  c += uMetier * teinte * vec3(1.0, 0.80, 0.46) * clamp(dot(N, Lm) * 0.7 + 0.4, 0.0, 1.0) * 2.1 / (1.0 + 6.0 * m2) * creux;

  vec3 dp = vec3(0.0, clamp(P.y, -2.4, 2.4) * 0.7, -1.3) - P;
  float p2 = dot(dp, dp);
  vec3 Lp = dp / sqrt(p2);
  c += uPorte * LUEUR * (teinte * 0.75 + 0.10) * clamp((dot(N, Lp) + 0.3) / 1.3, 0.0, 1.0) * 14.0 / (1.0 + 1.1 * p2) * creux;
  return c;
}
`

/** Pose de l'étoffe : tendue au métier, puis gonflée d'air, puis rideau à deux pans. */
export const glslPose = /* glsl */ `
const float LARGEUR_PLI = 1.32;

/** Ouverture locale : le bas part d'abord, le haut suit. */
float ouverture(float y) {
  float retard = 0.20 * smoothstep(-5.0, 5.2, y);
  return clamp((uRideau * 1.20 - retard), 0.0, 1.0);
}

vec3 etoffe(vec2 q) {
  float cote = q.x < 0.0 ? -1.0 : 1.0;
  float s = abs(q.x);
  float r = ouverture(q.y);
  float omega = 1.95 * r * (1.0 + 0.05 * sin(q.y * 0.7 + cote));
  float psi = (uAncre - s) / LARGEUR_PLI;
  psi += r * (0.20 * sin(psi * 1.9 + 1.1 + cote * 0.8) + 0.06 * sin(q.y * 0.9 + psi));
  vec3 pli = texture2D(tPli, vec2(psi, omega / ${flottant(2.35)} * (47.0 / 48.0) + 0.5 / 48.0)).xyz;
  float x = uAncre - LARGEUR_PLI * (pli.z * psi + pli.x);
  float z = LARGEUR_PLI * pli.y;

  // respiration : grandes ondes, nulles au bord du métier
  float libre = smoothstep(0.0, 3.4, uFront - q.x) * (1.0 - 0.82 * r);
  float t = uTemps;
  float a = q.x * 0.62 + q.y * 0.34 - t * 0.55;
  float b = q.x * 1.15 - q.y * 0.72 - t * 0.80;
  float v = 0.62 * sin(a + 0.8 * sin(b * 0.5)) + 0.30 * sin(b + 0.9 * sin(a)) + 0.09 * sin(q.x * 2.6 + q.y * 1.9 - t * 1.5);
  z += libre * uSouffle * (1.0 + 1.2 * min(abs(uVitesse), 1.0)) * 0.85 * v;
  z += libre * uGonfle * exp(-pow((q.x + 3.6) / 4.4, 2.0) - pow(q.y / 4.6, 2.0));
  vec2 m = q - uMain.xy;
  z += libre * uMain.z * 0.55 * exp(-dot(m, m) * 0.42);

  // le poids : le bas du rideau traîne et se balance
  float poids = smoothstep(4.5, -5.0, q.y);
  x += r * poids * (0.10 * sin(t * 1.1 + q.y * 0.5) - 0.35 * uVitesse);
  return vec3(cote * x, q.y, z);
}
`
