export const SOMMETS = `#version 300 es
in vec2 position;
out vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`

/** Équation des vagues : chaque point est tiré vers la moyenne de ses voisins. r = hauteur, g = vitesse. */
export const VAGUES = `#version 300 es
precision highp float;
uniform sampler2D uEau;
uniform vec2 uTexel;
uniform vec4 uTrait;
uniform float uForce;
uniform float uRayon;
in vec2 vUv;
out vec4 sortie;

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  return length(p - a - ab * clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0));
}

void main() {
  vec2 eau = texture(uEau, vUv).rg;
  float moyenne = 0.25 * (
    texture(uEau, vUv + vec2(uTexel.x, 0.0)).r + texture(uEau, vUv - vec2(uTexel.x, 0.0)).r +
    texture(uEau, vUv + vec2(0.0, uTexel.y)).r + texture(uEau, vUv - vec2(0.0, uTexel.y)).r);
  eau.g = (eau.g + (moyenne - eau.r) * 1.1) * 0.988;
  eau.r = (eau.r + eau.g) * 0.998;
  float d = segment(vUv, uTrait.xy, uTrait.zw) / uRayon;
  eau.r -= uForce * exp(-d * d);
  // Les bords absorbent les vagues au lieu de les renvoyer.
  vec2 e = smoothstep(vec2(0.0), vec2(0.05), vUv) * smoothstep(vec2(0.0), vec2(0.05), 1.0 - vUv);
  sortie = vec4(eau * mix(0.9, 1.0, e.x * e.y), 0.0, 1.0);
}`

/** La pièce : un mur, la porte de Shun posée au bord de l'eau, et son reflet suivi rayon par rayon. */
export const PIECE = `#version 300 es
precision highp float;
uniform sampler2D uEau;
uniform vec2 uTaille;
uniform vec3 uOeil;
uniform float uPlongee;
uniform float uFocale;
uniform float uCadre;
uniform float uNuit;
uniform float uTemps;
in vec2 vUv;
out vec4 sortie;

const float COTE = 3.0;
const vec2 DOMAINE = vec2(10.0, 9.0);

vec3 degrade(float y) {
  vec3 c = mix(vec3(1.0, 0.86, 0.66), vec3(0.996, 0.49, 0.231), smoothstep(0.0, 0.75, y));
  c = mix(c, vec3(1.0, 0.31, 0.07), smoothstep(0.5, 1.35, y));
  return mix(c, vec3(0.86, 0.19, 0.01), smoothstep(1.3, 2.25, y));
}

/** Distance au vide laissé par le battant : demi-arche du symbole Shun. */
float passage(vec2 p) {
  vec2 q = p - vec2(0.0, 1.586);
  float arche = q.y > 0.0 ? length(q) - 0.643 : abs(q.x) - 0.643;
  return max(arche, -0.051 - p.x);
}

vec3 mur(vec2 p, float flou) {
  float bas = max(p.y, 0.0);
  vec3 jour = mix(vec3(0.80, 0.79, 0.775), vec3(0.945, 0.94, 0.93), smoothstep(-0.5, 4.0, p.y)) - 0.02 * abs(p.x) * 0.5;
  vec3 nuit = vec3(0.034, 0.030, 0.032);
  float trou = passage(p);
  float halo = exp(-max(trou, 0.0) * 1.15);
  vec3 c = mix(jour, nuit, uNuit);
  c += vec3(1.0, 0.30, 0.06) * halo * mix(0.10, 0.20, uNuit);
  vec2 k = abs(p - vec2(0.0, COTE * 0.5)) - COTE * 0.5;
  float bloc = max(k.x, k.y);
  vec3 noir = mix(vec3(0.062, 0.058, 0.058), vec3(0.018, 0.015, 0.016), uNuit) + vec3(0.9, 0.24, 0.04) * exp(-max(trou, 0.0) * 9.0) * 0.28;
  c = mix(noir, c, smoothstep(-flou, flou, bloc));
  float poignee = length(p - vec2(-0.18, 0.94)) - 0.056;
  float lumiere = min(trou, poignee);
  return mix(degrade(bas) * mix(1.0, 1.12, uNuit), c, smoothstep(-flou, flou, lumiere));
}

float hauteur(vec2 p) {
  return texture(uEau, vec2(p.x, p.y) / DOMAINE + vec2(0.5, 0.0)).r;
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uTaille) / uCadre;
  float c = cos(uPlongee), s = sin(uPlongee);
  vec3 d = normalize(vec3(uv.x, uv.y * c - uFocale * s, -uFocale * c - uv.y * s));
  float tMur = -uOeil.z / d.z;
  vec3 q = uOeil + d * tMur;
  vec3 couleur;
  float pixel = 2.0 / (uCadre * uFocale);
  if (d.z < 0.0 && q.y > 0.0) {
    couleur = mur(q.xy, pixel * tMur * 0.6);
  } else {
    float t = -uOeil.y / d.y;
    vec3 p = uOeil + d * t;
    float e = 0.04;
    vec2 pente = vec2(hauteur(p.xz + vec2(e, 0.0)) - hauteur(p.xz - vec2(e, 0.0)), hauteur(p.xz + vec2(0.0, e)) - hauteur(p.xz - vec2(0.0, e))) / (2.0 * e);
    // Respiration de l'eau, même quand personne n'y touche.
    pente += 0.0045 * vec2(sin(p.x * 3.1 + p.z * 1.7 + uTemps * 0.9), cos(p.z * 4.3 - p.x * 1.2 + uTemps * 1.2));
    vec3 n = normalize(vec3(-pente.x, 1.0, -pente.y));
    vec3 r = reflect(d, n);
    r.y = abs(r.y);
    float l = p.z / max(-r.z, 0.05);
    vec2 m = p.xy + r.xy * l;
    vec3 reflet = mur(vec2(m.x, m.y), 0.012 + pixel * t + l * 0.006);
    float rasant = pow(1.0 - max(dot(-d, n), 0.0), 3.0);
    vec3 fond = mix(vec3(0.50, 0.49, 0.48), vec3(0.012, 0.009, 0.011), uNuit);
    couleur = mix(fond, reflet, mix(0.62, 0.55, uNuit) + 0.38 * rasant);
    // La lumière accroche la crête des vagues.
    couleur += vec3(1.0, 0.5, 0.22) * pow(max(dot(n, normalize(vec3(-p.x * 0.2, 1.0, -1.4))) - 0.58, 0.0), 3.0) * exp(-length(p.xz) * 0.5) * 1.4;
    couleur *= 1.0 - 0.35 * exp(-p.z * 26.0);
  }
  vec2 v = vUv - 0.5;
  couleur *= 1.0 - dot(v, v) * mix(0.22, 0.5, uNuit);
  couleur += (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) - 0.5) / 200.0;
  sortie = vec4(couleur, 1.0);
}`
