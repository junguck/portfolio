import * as THREE from "three"

/** Distance entre le centre du flacon et le mur. */
export const Z_MUR = -1.7

const nombre = (v: number) => v.toFixed(5)
const vec3 = (v: THREE.Vector3) => `vec3(${nombre(v.x)}, ${nombre(v.y)}, ${nombre(v.z)})`

/** Une boîte à lumière rectangulaire, tournée vers le flacon. Renvoie l'appel GLSL prêt à l'emploi. */
function boite(centre: [number, number, number], demi: [number, number], flou: [number, number]) {
  const c = new THREE.Vector3(...centre)
  const n = c.clone().negate().normalize()
  const u = new THREE.Vector3(0, 1, 0).cross(n).normalize()
  const v = n.clone().cross(u)
  return `boite(o, d, ${vec3(c)}, ${vec3(u)}, ${vec3(v)}, ${vec3(n)}, vec2(${demi.map(nombre)}), vec2(${flou.map(nombre)}))`
}

/** Le plateau : mur, chiffres, ombre et caustique, boîtes à lumière, espace orange derrière le mur. */
export const PLATEAU = /* glsl */ `
#define TOUR 6.28318530718
#define Z_MUR ${nombre(Z_MUR)}

uniform float uTemps;
uniform vec3 uCentreA, uBordA, uCentreB, uBordB, uChiffreA, uChiffreB;
uniform vec3 uPieceHaut, uPieceBas;
uniform vec4 uBalai;           // bord fixe, angle balayé, pivot (x, y)
uniform vec2 uFoyer;
uniform sampler2D uChiffres;
uniform float uCadreChiffres;
uniform sampler2D uCaustique;
uniform vec3 uCadreCaustique;  // centre (x, y), demi-largeur
uniform vec4 uOmbre;           // centre (x, y), cosinus et sinus du roulis
uniform vec3 uCle;             // force de l'ombre, de la caustique, envol du bouchon
uniform vec4 uEclat;           // position du col, intensité de la gerbe
uniform vec4 uPorte;           // fente, angle des battants, distance du gond, lueur
uniform vec3 uBraiseCoeur, uBraiseClair, uBraiseVif, uBraiseSombre;

float trame(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

/** Un grain très léger, contre les bandes dans les dégradés. */
vec3 grain(vec3 c) { return c + (trame(gl_FragCoord.xy) - 0.5) * 0.011 * sqrt(max(c, 0.0)); }

float boite(vec3 o, vec3 d, vec3 c, vec3 u, vec3 v, vec3 n, vec2 demi, vec2 flou) {
  float t = dot(c - o, n) / min(dot(d, n), -1e-4);
  if (dot(d, n) > -1e-4 || t < 0.0) return 0.0;
  vec3 q = o + d * t - c;
  vec2 k = abs(vec2(dot(q, u), dot(q, v))) - demi;
  vec2 s = 1.0 - smoothstep(-flou, flou, k);
  return s.x * s.y;
}

/** Couleur du mur : l'heure nouvelle est peinte par la grande aiguille. */
vec3 teinteMur(vec2 p, float px) {
  float d = smoothstep(0.02, 1.0, length((p - uFoyer) * vec2(0.86, 1.0)) / 4.9);
  vec3 a = mix(uCentreA, uBordA, d);
  if (uBalai.y <= 0.0) return a;
  vec3 b = mix(uCentreB, uBordB, d);
  if (uBalai.y >= TOUR) return b;
  vec2 v = p - uBalai.zw;
  float r = length(v);
  float ang = mod(atan(v.x, v.y) - uBalai.x, TOUR);
  float force = sqrt(max(sin(uBalai.y * 0.5), 0.0));
  a *= 1.0 - 0.2 * force * exp(-max(min(ang - uBalai.y, TOUR - ang), 0.0) * r / 0.3);
  b *= 1.0 + 0.05 * force * exp(-max(uBalai.y - ang, 0.0) * r / 0.6);
  float c = clamp((uBalai.y - ang) * r / px + 0.5, 0.0, 1.0);
  float e = (ang < TOUR * 0.5 ? ang : ang - TOUR) * r;
  if (abs(e) < px && TOUR - uBalai.y > 1e-3) c = clamp(e / px + 0.5, 0.0, 1.0);
  return mix(a, b, c);
}

/** Lumière reçue par le mur : ombre du flacon, et ce que le verre et le liquide y projettent. */
vec3 eclairement(vec2 p) {
  vec2 v = p - uOmbre.xy;
  vec2 q = vec2(v.x * uOmbre.z + v.y * uOmbre.w, v.y * uOmbre.z - v.x * uOmbre.w);
  vec2 k = abs(q - vec2(0.0, 1.33 + uCle.z * 6.0)) - vec2(0.16, 0.25);
  float bouchon = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - 0.04;
  float ombre = 1.0 - smoothstep(-0.32, 0.38, min(length(q) - 1.0, bouchon));
  vec2 uv = (p - uCadreCaustique.xy) / (2.0 * uCadreCaustique.z) + 0.5;
  vec3 c = vec3(0.0);
  if (uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0)
    c = textureLod(uCaustique, uv, 1.6).rgb * 0.6 + textureLod(uCaustique, uv, 3.2).rgb * 0.4;
  return vec3(1.0 - uCle.x * ombre) + uCle.y * c;
}

/** Lumières posées sur le mur : la gerbe, puis la fente. */
vec3 halos(vec2 p) {
  vec2 v = p - uEclat.xy;
  float g = uEclat.w * (0.5 * exp(-dot(v, v) / 0.9) + 0.08 * exp(-dot(v, v) / 5.0));
  float x = abs(p.x);
  float f = uPorte.w * 0.62 * exp(-x / 1.05);
  return g * vec3(1.0, 0.93, 0.66) + f * uBraiseVif + uPorte.w * exp(-x / 0.2) * vec3(0.42, 0.13, 0.02);
}

vec2 masqueChiffres(vec2 p, float lod) {
  vec2 uv = p / (2.0 * uCadreChiffres) + 0.5;
  vec2 b = step(abs(uv - 0.5), vec2(0.5));
  return textureLod(uChiffres, uv, lod).rg * b.x * b.y;
}

float ombreChiffres(vec2 p) {
  vec2 a = masqueChiffres(p + vec2(-0.09, 0.1), 3.4), b = masqueChiffres(p + vec2(-0.16, 0.18), 5.2);
  return 0.16 * max(a.x, a.y) + 0.14 * max(b.x, b.y);
}

/** Le mur complet, tel que le voient les rayons sortis du verre. \`ecart\` sépare le rouge du bleu. */
vec3 mur(vec2 p, float px, float lod, vec2 ecart) {
  vec3 c = teinteMur(p, px) * (1.0 - ombreChiffres(p));
  vec2 v = masqueChiffres(p, lod), r = masqueChiffres(p + ecart, lod), b = masqueChiffres(p - ecart, lod);
  c = mix(c, uChiffreA, vec3(r.x, v.x, b.x));
  c = mix(c, uChiffreB, vec3(r.y, v.y, b.y));
  return c * eclairement(p) + halos(p);
}

/** Derrière le mur : la lumière de la porte. */
vec3 vide(vec3 o, vec3 d) {
  vec2 p = o.xy + d.xy * ((-11.0 - o.z) / min(d.z, -0.05));
  float r = length(p * vec2(0.92, 0.78) - vec2(0.0, -0.4)) / 6.2;
  vec3 c = mix(uBraiseCoeur, uBraiseClair, smoothstep(0.0, 0.28, r));
  c = mix(c, uBraiseVif, smoothstep(0.18, 0.62, r));
  return mix(c, uBraiseSombre, smoothstep(0.55, 1.5, r));
}

/** La pièce, pour les reflets et les rayons qui ne touchent pas le mur. */
vec3 salle(vec3 o, vec3 d) {
  vec3 c = mix(uPieceBas, uPieceHaut, smoothstep(-0.75, 0.85, d.y));
  c *= mix(1.0, mix(0.13, 0.6, min(uPorte.y, 1.0)), smoothstep(-0.3, 0.55, d.z));
  c += vec3(1.0, 0.985, 0.96) * (
    5.2 * ${boite([-3.9, 0.9, 4.2], [0.62, 3.6], [0.1, 0.5])}
    + 6.5 * ${boite([5.3, 0.6, 1.3], [0.24, 3.4], [0.05, 0.5])}
    + 2.6 * ${boite([1.9, 5.4, 6.4], [2.5, 1.5], [0.35, 0.35])}
    + 3.4 * ${boite([-1.2, 6.2, 0.6], [2.6, 0.9], [0.5, 0.4])}
  );
  vec3 l = uEclat.xyz - o;
  float a = max(dot(d, normalize(l)), 0.0);
  c += uEclat.w * vec3(1.0, 0.94, 0.72) * (7.0 * pow(a, 90.0) + 1.1 * pow(a, 9.0));
  c += uPorte.w * uBraiseClair * 1.6 * exp(-abs(d.x) * 5.0) * smoothstep(0.35, -0.5, d.z);
  return c;
}

/** Ce que voit un rayon qui quitte le flacon : le mur, ses battants ouverts, ou la pièce. */
vec3 fond(vec3 o, vec3 d, float px, float lod, vec3 droit) {
  vec3 piece = salle(o, d) + uPieceHaut * 0.22;
  if (d.z > -0.03) return piece;
  float k = smoothstep(-0.03, -0.3, d.z);
  if (uPorte.y > 0.0) {
    float c = o.x + d.x * (Z_MUR - o.z) / d.z < 0.0 ? -1.0 : 1.0;
    float ca = cos(uPorte.y), sa = sin(uPorte.y);
    vec3 g = vec3(c * uPorte.z, 0.0, Z_MUR);
    vec3 n = vec3(-c * sa, 0.0, ca);
    float t = dot(g - o, n) / dot(d, n);
    vec3 q = o + d * t - g;
    float s = -c * dot(q, vec3(ca, 0.0, c * sa));
    if (t < 0.0 || s > uPorte.z) return mix(piece, vide(o, d), k);
    return mix(piece, mur(vec2(c * (uPorte.z - s), o.y + d.y * t), px, lod, vec2(0.0)) * mix(1.0, 0.45, sa), k);
  }
  vec2 p = o.xy + d.xy * (Z_MUR - o.z) / d.z;
  vec2 ecart = clamp((p - droit.xy) * 0.022, -0.09, 0.09);
  // Loin du flacon, le plateau n'est plus éclairé : c'est ce noir qui dessine le bord du verre.
  float loin = smoothstep(2.6, 7.5, length(p - uFoyer));
  return mix(piece, mur(p, px, lod, ecart) * mix(1.0, 0.42, loin), k);
}
`

/** Le flacon : deux solides de révolution emboîtés, le verre et la cavité, traversés rayon par rayon. */
export const FLACON = /* glsl */ `
const float R_EXT = 1.0, E_EXT = 0.300, C_EXT = 0.235;
const float R_CAV = 0.845, E_CAV = 0.178, C_CAV = 0.085;
const float BOMBE = 0.055;
const float N_VERRE = 1.5, N_LIQ = 1.36;

uniform vec3 uNiveau;   // hauteur, pente latérale, pente vers la caméra
uniform vec4 uOndes;    // deux ondes stationnaires, agitation, phase
uniform vec3 uLiquide;  // lumière transmise sur l'épaisseur nominale
uniform vec3 uVerre;
uniform float uCoupe;   // 0 : flacon entier ; ±1 : moitié gauche, moitié droite

vec3 gHaut;
float gLong, gBord;

float profil(vec3 p, float R, float E, float C) {
  float r2 = dot(p.xy, p.xy);
  vec2 q = vec2(sqrt(r2) - (R - C), abs(p.z) + BOMBE * r2 - (E - C));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - C;
}
vec3 normaleProfil(vec3 p, float R, float E, float C) {
  float r = max(length(p.xy), 1e-4);
  vec2 q = vec2(r - (R - C), abs(p.z) + BOMBE * r * r - (E - C));
  vec2 g = q.x > 0.0 && q.y > 0.0 ? normalize(q) : (q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0));
  g.x += g.y * 2.0 * BOMBE * r;
  return normalize(vec3(p.xy / r * g.x, p.z < 0.0 ? -g.y : g.y));
}
float sdExt(vec3 p) {
  float d = profil(p, R_EXT, E_EXT, C_EXT);
  return uCoupe == 0.0 ? d : max(d, uCoupe * p.x);
}
vec3 normaleExt(vec3 p) {
  if (uCoupe != 0.0 && uCoupe * p.x > profil(p, R_EXT, E_EXT, C_EXT) - 0.0004) return vec3(uCoupe, 0.0, 0.0);
  return normaleProfil(p, R_EXT, E_EXT, C_EXT);
}
float sdCav(vec3 p) { return profil(p, R_CAV, E_CAV, C_CAV); }

/** Hauteur au-dessus de la surface du liquide (négatif : dedans). */
float surface(vec3 p) {
  float x = (p.x * gHaut.y - p.y * gHaut.x) / max(length(gHaut.xy), 1e-3);
  float h = uNiveau.x + uNiveau.y * sin(1.86 * x) + uNiveau.z * p.z
    + uOndes.x * cos(3.72 * x) + uOndes.y * sin(5.58 * x)
    + uOndes.z * (0.6 * sin(11.0 * x - uOndes.w * 4.3 + p.z * 5.0) + 0.4 * sin(18.0 * x + uOndes.w * 5.9 - p.z * 9.0));
  return dot(p, gHaut) - h;
}
vec3 normaleSurface(vec3 p) {
  const float e = 0.004;
  float s = surface(p);
  return normalize(vec3(surface(p + vec3(e, 0, 0)) - s, surface(p + vec3(0, e, 0)) - s, surface(p + vec3(0, 0, e)) - s));
}

float fresnel(float c, float eta) {
  c = clamp(c, 0.001, 1.0);
  float g = 1.0 / (eta * eta) - 1.0 + c * c;
  if (g <= 0.0) return 1.0;
  g = sqrt(g);
  float a = (g - c) / (g + c), b = (c * (g + c) - 1.0) / (c * (g - c) + 1.0);
  return 0.5 * a * a * (1.0 + b * b);
}

vec3 absorber(float l) { return pow(uLiquide, vec3(l * 2.8)); }

/**
 * Suit un rayon déjà entré dans le flacon jusqu'à sa sortie.
 * milieu : 0 verre, 1 air de la cavité, 2 liquide.
 */
bool traverser(inout vec3 p, inout vec3 d, inout vec3 T, int milieu) {
  gLong = 0.0;
  gBord = 10.0;
  for (int i = 0; i < EVENEMENTS; i++) {
    if (milieu == 0) {
      float t = 0.006, a = 0.0, b = 0.0;
      for (int k = 0; k < PAS; k++) {
        vec3 q = p + d * t;
        a = -sdExt(q);
        b = sdCav(q);
        float h = min(a, b);
        if (h < 0.0007) break;
        t += h;
      }
      p += d * t;
      T *= exp(-uVerre * t);
      vec3 n;
      float eta = N_VERRE;
      int suite = 3;
      if (a < b) {
        n = -normaleExt(p);
      } else {
        n = normaleProfil(p, R_CAV, E_CAV, C_CAV);
        float s = surface(p);
        if (gBord > 9.0) gBord = s;
        suite = s < 0.0 ? 2 : 1;
        if (suite == 2) eta = N_VERRE / N_LIQ;
      }
      vec3 r = refract(d, n, eta);
      if (dot(r, r) < 0.1) {
        d = reflect(d, n);
      } else {
        T *= 1.0 - fresnel(-dot(d, n), eta);
        d = r;
        if (suite == 3) return true;
        milieu = suite;
      }
    } else {
      bool liq = milieu == 2;
      float t = 0.003, a = 1.0, b = 0.0;
      for (int k = 0; k < PAS; k++) {
        vec3 q = p + d * t;
        a = uCoupe == 0.0 ? 1.0 : -uCoupe * q.x;
        b = -sdCav(q);
        float h = min(a, b);
        if (h < 0.0007) break;
        t += h;
      }
      float f1 = surface(p + d * t);
      if ((f1 < 0.0) != liq) {
        // Le rayon traverse la surface : on la trouve par fausse position.
        float u = 0.0, v = t, fu = surface(p), fv = f1, m = t;
        if ((fu < 0.0) != liq) fu = liq ? -1e-4 : 1e-4;
        for (int k = 0; k < 4; k++) {
          m = mix(u, v, clamp(fu / (fu - fv), 0.02, 0.98));
          float fm = surface(p + d * m);
          if ((fm < 0.0) == liq) { u = m; fu = fm; } else { v = m; fv = fm; }
        }
        p += d * m;
        if (liq) { T *= absorber(m); gLong += m; }
        vec3 n = normaleSurface(p);
        if (dot(n, d) > 0.0) n = -n;
        float eta = liq ? N_LIQ : 1.0 / N_LIQ;
        vec3 r = refract(d, n, eta);
        if (dot(r, r) < 0.1) {
          d = reflect(d, n);
        } else {
          T *= 1.0 - fresnel(-dot(d, n), eta);
          d = r;
          milieu = liq ? 1 : 2;
        }
        p += d * 0.002;
      } else {
        p += d * t;
        if (liq) { T *= absorber(t); gLong += t; }
        bool coupe = a < b;
        vec3 n = coupe ? vec3(-uCoupe, 0.0, 0.0) : -normaleProfil(p, R_CAV, E_CAV, C_CAV);
        float eta = (liq ? N_LIQ : 1.0) / (coupe ? 1.0 : N_VERRE);
        vec3 r = refract(d, n, eta);
        if (dot(r, r) < 0.1) {
          d = reflect(d, n);
        } else {
          T *= 1.0 - fresnel(-dot(d, n), eta);
          d = r;
          if (coupe) return true;
          milieu = 0;
        }
      }
    }
  }
  return false;
}
`

/** Ouverture du mur comme deux battants : le bord central recule, les gonds restent en place. */
export const BATTANTS = /* glsl */ `
vec3 battre(vec3 p, float cote) {
  vec3 q = p - vec3(cote * uPorte.z, 0.0, Z_MUR);
  float c = cos(uPorte.y), s = sin(uPorte.y);
  return vec3(cote * uPorte.z + q.x * c - cote * q.z * s, p.y, Z_MUR + cote * q.x * s + q.z * c);
}
`
