export const SOMMETS = `#version 300 es
void main() {
  // Un seul triangle qui couvre l'écran.
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

/**
 * Couloir infini : une travée répétée le long de z. Chaque travée a un mur traversant percé d'une grande arche
 * et une fenêtre en arche de chaque côté. La forme est trouvée par raymarching ; l'ombre, elle, est exacte :
 * on suit le rayon vers le soleil et on regarde s'il passe par les arches.
 */
export const FRAGMENTS = `#version 300 es
precision highp float;

uniform vec2 uTaille;
uniform float uAvance;
uniform vec3 uSoleil;
uniform vec2 uRegard;
uniform float uElan;
uniform float uNuit;
uniform float uGrain;
uniform int uRayons;
out vec4 sortie;

const float PAS = 4.2;
const float DEMI = 2.15;
const float HAUT = 4.9;
const float MUR = 0.6;
const vec2 FENETRE = vec2(1.0, 2.15);
const vec2 PASSAGE = vec2(1.38, 2.5);
const float TRAVERS = 0.3;

float arche(vec2 p, vec2 a) {
  return p.y < a.y ? abs(p.x) - a.x : length(p - vec2(0.0, a.y)) - a.x;
}

float scene(vec3 p) {
  float x = abs(p.x);
  float z = mod(p.z, PAS) - PAS * 0.5;
  float cote = max(max(DEMI - x, x - DEMI - MUR), -arche(vec2(z, p.y), FENETRE));
  float plafond = max(max(HAUT - p.y, p.y - HAUT - 0.5), x - DEMI - MUR);
  float travers = max(PAS * 0.5 - abs(z) - TRAVERS, -arche(p.xy, PASSAGE));
  travers = max(travers, max(x - DEMI - 0.1, p.y - HAUT - 0.1));
  return min(min(cote, plafond), min(travers, p.y));
}

vec3 normale(vec3 p) {
  const vec2 e = vec2(1.0, -1.0) * 0.0012;
  return normalize(e.xyy * scene(p + e.xyy) + e.yyx * scene(p + e.yyx) + e.yxy * scene(p + e.yxy) + e.xxx * scene(p + e.xxx));
}

/** Pleine lumière jusqu'au bord de l'arche, puis pénombre de largeur 2w au-delà. */
float ouverture(float bord, float w) {
  return smoothstep(w, -w, bord - w);
}

/** Part de soleil reçue en p : le rayon doit sortir par une fenêtre sans heurter un mur traversant. */
float soleil(vec3 p, float flou) {
  vec3 s = uSoleil;
  float cote = s.x < 0.0 ? -1.0 : 1.0;
  float loin = cote * p.x;
  if (loin > DEMI + MUR) return 1.0;
  if (loin < -DEMI - MUR) return 0.0;
  float ax = max(abs(s.x), 1e-3);
  float t1 = max((DEMI - loin) / ax, 0.0);
  float t2 = (DEMI + MUR - loin) / ax;
  vec3 q1 = p + s * t1;
  vec3 q2 = p + s * t2;
  float w1 = 0.012 + t1 * flou;
  float w2 = 0.012 + t2 * flou;
  float v = ouverture(arche(vec2(mod(q1.z, PAS) - PAS * 0.5, q1.y), FENETRE), w1);
  v *= ouverture(arche(vec2(mod(q2.z, PAS) - PAS * 0.5, q2.y), FENETRE), w2);
  if (v < 0.004) return 0.0;
  float sens = s.z > 0.0 ? 1.0 : -1.0;
  float premier = s.z > 0.0 ? ceil((p.z - TRAVERS) / PAS) : floor((p.z + TRAVERS) / PAS);
  for (int i = 0; i < 3; i++) {
    float k = (premier + sens * float(i)) * PAS;
    float a = (k - sens * TRAVERS - p.z) / s.z;
    float b = (k + sens * TRAVERS - p.z) / s.z;
    if (a > t1) break;
    if (b < 0.0) continue;
    a = max(a, 0.0);
    b = min(b, t1);
    float wa = 0.012 + a * flou;
    float wb = 0.012 + b * flou;
    v *= ouverture(arche(p.xy + s.xy * a, PASSAGE), wa) * ouverture(arche(p.xy + s.xy * b, PASSAGE), wb);
  }
  return v;
}

float occlusion(vec3 p, vec3 n) {
  float o = 0.0;
  float f = 1.0;
  for (int i = 1; i <= 5; i++) {
    float h = 0.16 * float(i);
    o += (h - scene(p + n * h)) * f;
    f *= 0.72;
  }
  return clamp(1.0 - o * 0.62, 0.0, 1.0);
}

/** Le dégradé des affiches Shun, de l'ombre à la pleine lumière. */
vec3 rampe(float v) {
  vec3 c = mix(vec3(0.052, 0.012, 0.016), vec3(0.27, 0.038, 0.018), smoothstep(0.0, 0.2, v));
  c = mix(c, vec3(0.918, 0.231, 0.024), smoothstep(0.16, 0.46, v));
  c = mix(c, vec3(1.0, 0.329, 0.086), smoothstep(0.42, 0.58, v));
  c = mix(c, vec3(0.996, 0.49, 0.231), smoothstep(0.55, 0.74, v));
  c = mix(c, vec3(0.996, 0.78, 0.569), smoothstep(0.7, 0.93, v));
  return mix(c, vec3(1.0, 0.95, 0.87), smoothstep(0.9, 1.25, v));
}

float bruit(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

/**
 * Avance jusqu'à la première surface. Quand le rayon frôle une arête de moins d'un pixel, on garde
 * sa distance et la part de pixel couverte : c'est ce qui lisse les bords sans suréchantillonner.
 */
float marcher(vec3 o, vec3 d, float loin, int pas, float pixel, out bool touche, out vec2 frole) {
  float t = 0.02;
  float avant = 1e9;
  touche = false;
  frole = vec2(0.0);
  for (int i = 0; i < pas; i++) {
    float h = scene(o + d * t);
    if (h < 0.00025 * t + 0.0003) { touche = true; break; }
    // Plus courte distance entre les deux dernières sphères, pas seulement à leurs centres.
    float y = h * h / (2.0 * avant);
    float rayon = pixel * t;
    float part = 1.0 - sqrt(max(h * h - y * y, 0.0)) / rayon;
    if (part > frole.y) frole = vec2(t - y, part);
    avant = h;
    t += h;
    if (t > loin) break;
  }
  return min(t, loin);
}

float ciel(vec3 d) {
  return 1.02 - 0.32 * smoothstep(0.0, 0.7, d.y);
}

/** Lumière renvoyée par le point p, avant passage dans le dégradé. */
float eclairer(vec3 p, vec3 n) {
  float direct = max(dot(n, uSoleil), 0.0);
  if (direct > 0.0) direct *= soleil(p + n * 0.004, 0.012);
  float haut = p.y / HAUT;
  float ambiance = mix(0.3, 0.17, uNuit) * (0.62 + 0.23 * n.y + 0.24 * (1.0 - haut));
  // Les faces tournées vers les fenêtres éclairées reçoivent un peu plus de lumière.
  ambiance += 0.1 * max(-n.z, 0.0) + 0.05 * max(n.x * sign(uSoleil.x), 0.0);
  float rebond = 0.16 * uSoleil.y * (1.0 - haut) * max(1.0 - n.y, 0.0);
  return (ambiance + rebond) * mix(0.25, 1.0, occlusion(p, n)) + direct * mix(0.92, 0.8, uNuit);
}

float surface(vec3 p, vec3 d, float t) {
  vec3 n = normale(p);
  float v = eclairer(p, n);
  float x = abs(p.x);
  // Sol ciré : un second trajet, plus court, pour un reflet qui s'éteint avec la distance.
  if (n.y > 0.9 && p.y < 0.02 && x < DEMI + MUR) {
    vec3 r = reflect(d, vec3(0.0, 1.0, 0.0));
    bool touche;
    vec2 frole;
    float l = marcher(p + vec3(0.0, 0.004, 0.0), r, 14.0, 40, 1e-4, touche, frole);
    vec3 q = p + r * l;
    float reflet = touche ? eclairer(q, normale(q)) : ciel(r);
    float force = (0.06 + 0.62 * pow(1.0 - max(-d.y, 0.0), 4.0)) * exp(-l * 0.17);
    v = mix(v, reflet, force);
  }
  float brume = 1.0 - exp(-max(t - 5.0, 0.0) * 0.042);
  float dehors = smoothstep(DEMI + MUR, DEMI + 9.0, x);
  return mix(v, 0.98, max(brume, dehors));
}

void main() {
  float cote = min(uTaille.y, uTaille.x * 1.12);
  vec2 uv = (gl_FragCoord.xy * 2.0 - uTaille) / cote;
  float focale = 1.42 - uElan * 0.3;
  vec3 o = vec3(uRegard.x * 0.32, 1.62 + uRegard.y * 0.12, uAvance);
  vec3 d = normalize(vec3(uv.x, uv.y + 0.16, focale));
  float a = uRegard.x * 0.1;
  d.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * d.xz;

  bool touche;
  vec2 frole;
  float t = marcher(o, d, 62.0, 120, 2.2 / (cote * focale), touche, frole);
  float v = touche ? surface(o + d * t, d, t) : ciel(d);
  if (frole.y > 0.02 && frole.x < t - 0.05) {
    v = mix(v, surface(o + d * frole.x, d, frole.x), frole.y);
  }

  // Rayons visibles dans l'air, échantillonnés avec un décalage par pixel.
  if (uRayons > 0) {
    float pas = min(t, 20.0) / float(uRayons);
    float g = bruit(gl_FragCoord.xy + uGrain);
    float somme = 0.0;
    for (int i = 0; i < uRayons; i++) {
      vec3 q = o + d * pas * (float(i) + g);
      somme += soleil(q, 0.02) * exp(-q.y * 0.12);
    }
    v += somme * pas * 0.028 * (0.55 + 0.45 * pow(max(dot(d, uSoleil), 0.0), 2.0));
  }

  vec2 e = gl_FragCoord.xy / uTaille - 0.5;
  v *= 1.0 - dot(e, e) * 0.42;
  vec3 c = rampe(v);
  c += (bruit(gl_FragCoord.xy + 17.0) - 0.5) / 160.0;
  sortie = vec4(c, 1.0);
}`
