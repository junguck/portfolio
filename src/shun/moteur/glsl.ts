/**
 * Éclairage maison. Tout est calculé avec des formes exactes (arches, rectangles) : les ombres et
 * les reflets sont doux, sans grain de rendu, et ils suivent la porte à chaque image.
 */
export const BASE = /* glsl */ `
  #define PI 3.141592653589793

  float sat(float x) { return clamp(x, 0.0, 1.0); }

  /* Bord adouci : 1 dedans (d < 0), 0 dehors, sur une largeur s. */
  float adoucir(float d, float s) { return 1.0 / (1.0 + exp(clamp(4.0 * d / s, -30.0, 30.0))); }

  /* Segment [-h, h] flouté sur une largeur s. */
  float couvre(float x, float h, float s) {
    float k = 4.0 / s;
    return 1.0 / (1.0 + exp(clamp(-k * (h - x), -30.0, 30.0))) + 1.0 / (1.0 + exp(clamp(-k * (h + x), -30.0, 30.0))) - 1.0;
  }

  /* Arche de demi-largeur r et de hauteur h, ouverte vers le bas : le sol ferme la forme. */
  float sdArche(vec2 p, float r, float h) {
    float yc = h - r;
    return (p.y > yc ? length(vec2(p.x, p.y - yc)) : abs(p.x)) - r;
  }

  float sdRect(vec2 p, vec2 b) {
    vec2 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  }

  float schlick(float f0, float nv, float rugosite) {
    float f = pow(1.0 - nv, 5.0);
    return f0 + (max(1.0 - rugosite, f0) - f0) * f;
  }

  float grainIG(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`

/** Boîtes à lumière du studio : rectangles lumineux reflétés par les matières satinées. */
export const BOITES = /* glsl */ `
  uniform vec3 uBoiteC[NB_BOITES];
  uniform vec3 uBoiteU[NB_BOITES];
  uniform vec3 uBoiteV[NB_BOITES];
  uniform vec3 uBoiteL[NB_BOITES];
  uniform float uBoiteF[NB_BOITES];

  vec3 refletBoites(vec3 P, vec3 R, float alpha) {
    vec3 somme = vec3(0.0);
    for (int i = 0; i < NB_BOITES; i++) {
      float hu = length(uBoiteU[i]);
      float hv = length(uBoiteV[i]);
      vec3 U = uBoiteU[i] / hu;
      vec3 W = uBoiteV[i] / hv;
      vec3 N = cross(U, W);
      vec3 versC = uBoiteC[i] - P;
      float dn = dot(R, N);
      float t = dot(versC, N) / (abs(dn) < 1e-4 ? 1e-4 : dn);
      if (t > 0.0) {
        vec3 h = R * t - versC;
        float flou = uBoiteF[i] + alpha * t;
        somme += uBoiteL[i] * couvre(dot(h, U), hu, flou) * couvre(dot(h, W), hv, flou) * smoothstep(0.0, 0.2, abs(dn));
      }
    }
    return somme;
  }

  vec3 diffusBoites(vec3 P, vec3 N) {
    vec3 somme = vec3(0.0);
    for (int i = 0; i < NB_BOITES; i++) {
      vec3 L = uBoiteC[i] - P;
      float r2 = dot(L, L);
      L /= sqrt(r2);
      vec3 Nl = cross(uBoiteU[i], uBoiteV[i]);
      float aire = 4.0 * length(Nl);
      Nl = normalize(Nl);
      somme += uBoiteL[i] * aire * sat(dot(N, L) * 0.9 + 0.1) * abs(dot(L, Nl)) / (PI * r2 + aire);
    }
    return somme;
  }
`

/**
 * La lumière d'une porte. Tout est exprimé dans le repère de la porte : sol en y = 0, façade en z = 0,
 * fond lumineux en z = -uRecul, charnière en x = -uRayon. Le battant s'ouvre vers +z d'un angle uAngle.
 */
export const PORTE = /* glsl */ `
  uniform float uRayon;
  uniform float uHaut;
  uniform float uRecul;
  uniform vec2 uAngle;
  uniform float uForce;
  uniform float uBattant;
  uniform sampler2D uDegrade;
  uniform sampler2D uImage;
  uniform float uAvecImage;
  uniform vec4 uCadrage;

  vec3 lumierePorte(vec2 q, float flou) {
    vec3 c = textureLod(uDegrade, vec2(0.5, clamp(q.y / uHaut, 0.004, 0.996)), 0.0).rgb;
    #ifdef AVEC_IMAGE
      vec2 uv = (vec2(q.x / uRayon, q.y / uHaut * 2.0 - 1.0) * uCadrage.xy + uCadrage.zw) * 0.5 + 0.5;
      vec3 im = textureLod(uImage, clamp(uv, 0.002, 0.998), log2(1.0 + flou * 260.0)).rgb;
      c = mix(c, im, uAvecImage);
    #endif
    return c * uForce;
  }

  /* Part de la lumière arrêtée par le battant entre P et P + L (t < 1). */
  float ombreBattant(vec3 P, vec3 L, float tMax, float flou) {
    // Vu de dessus, le battant est un segment : on mesure de combien le rayon passe à côté de ses deux bouts.
    vec2 l = L.xz;
    float n2 = max(dot(l, l), 1e-6);
    float inv = inversesqrt(n2);
    vec2 h = vec2(-uRayon, 0.0) - 0.1 * uAngle - P.xz;
    vec2 b = h + (2.0 * uRayon + 0.1) * uAngle;
    float eH = (l.x * h.y - l.y * h.x) * inv;
    float eB = (l.x * b.y - l.y * b.x) * inv;
    float ecart = eH - eB;
    if (abs(ecart) < 1e-5) return 0.0;
    float tH = dot(h, l) / n2;
    float tB = dot(b, l) / n2;
    float k = clamp(eH / ecart, 0.0, 1.0);
    float t = mix(tH, tB, k);
    if (t < 1e-3 || t > tMax) return 0.0;
    float sH = flou * max(tH, 0.0) + 0.004;
    float sB = flou * max(tB, 0.0) + 0.004;
    float couvert = abs(smoothstep(-sB, sB, eB) - smoothstep(-sH, sH, eH));
    float x = (2.0 * k - 1.0) * uRayon;
    float sommet = uHaut - uRayon + sqrt(max(uRayon * uRayon - x * x, 0.0));
    return uBattant * couvert * adoucir(P.y + L.y * t - sommet, flou * t + 0.004);
  }

  /* Vrai si P est dans l'épaisseur du bloc ou derrière lui : la lumière de la porte ne l'atteint pas. */
  bool enferme(vec3 P) { return P.z < 0.001 && sdArche(P.xy, uRayon, uHaut) > 0.05; }

  /* Ce que voit un rayon parti de P : le fond lumineux à travers l'ouverture, masqué par le battant. */
  vec3 rayonPorte(vec3 P, vec3 R, float alpha) {
    if (R.z > -1e-3 || enferme(P)) return vec3(0.0);
    float tE = (-uRecul - P.z) / R.z;
    if (tE <= 0.0) return vec3(0.0);
    vec3 E = P + R * tE;
    float vis = 1.0;
    if (P.z > 0.0) {
      float tF = -P.z / R.z;
      vis = adoucir(sdArche((P + R * tF).xy, uRayon, uHaut), alpha * tF + 0.004);
    }
    float fond = adoucir(sdArche(E.xy, uRayon, uHaut), alpha * tE + 0.004);
    vis *= 1.0 - ombreBattant(P, R, tE, alpha);
    return lumierePorte(vec2(clamp(E.x, -uRayon, uRayon), E.y), alpha * tE) * vis * mix(0.3, 1.0, fond);
  }
`

/** Éclairement reçu de la porte : somme sur quelques points du fond lumineux, à bords adoucis. */
export const ECLAIREMENT = /* glsl */ `
  uniform vec3 uEch[NB_ECH];
  uniform vec3 uEchC[NB_ECH];
  uniform float uEchPas;

  vec3 eclairementPorte(vec3 P, vec3 N) {
    vec3 somme = vec3(0.0);
    if (enferme(P)) return somme;
    for (int i = 0; i < NB_ECH; i++) {
      vec3 L = vec3(uEch[i].xy, -uRecul) - P;
      float r2 = dot(L, L) + 0.02;
      float r = sqrt(r2);
      float cosP = dot(L, N) / r;
      float cosE = -L.z / r;
      if (cosP <= 0.0 || cosE <= 0.0) continue;
      float vis = 1.0;
      if (P.z > 0.0) {
        float t = P.z / (P.z + uRecul);
        vis = adoucir(sdArche((P + L * t).xy, uRayon, uHaut), uEchPas * t + 0.01);
      }
      vis *= 1.0 - ombreBattant(P, L, 1.0, uEchPas);
      somme += uEchC[i] * (uEch[i].z * vis * cosP * cosE / r2);
    }
    return somme * (uForce / PI);
  }
`

/** Le mot « shun » en volume : distance exacte aux lettres du logo (1 unité = 100 unités du glyphe). */
export const MOT = /* glsl */ `
  #define DEMI_MOT 6.79
  uniform float uDemiProf;

  /* Fente à fond rond : demi-droite de rayon r partant de c dans la direction d. */
  float sdFente(vec2 p, vec2 c, float r, vec2 d) {
    vec2 q = p - c;
    return length(q - d * max(dot(q, d), 0.0)) - r;
  }

  float sdLettres(vec2 p) {
    p.x += DEMI_MOT;
    vec2 m = vec2(1.42, 2.3);
    float s = max(sdRect(p - m, m), -min(sdFente(p, vec2(1.295, 3.305), 0.715, vec2(1.0, 0.0)), sdFente(p, vec2(1.545, 1.295), 0.715, vec2(-1.0, 0.0))));
    vec2 q = p - vec2(3.58, 0.0);
    float h = max(sdRect(q - m, m), -sdFente(q, vec2(1.42, 3.18), 0.84, vec2(0.0, -1.0)));
    h = min(h, sdRect(q - vec2(0.29, 5.6), vec2(0.29, 1.3)));
    q = p - vec2(7.16, 0.0);
    float u = max(sdRect(q - m, m), -sdFente(q, vec2(1.42, 1.42), 0.84, vec2(0.0, 1.0)));
    q = p - vec2(10.74, 0.0);
    float n = max(sdRect(q - m, m), -sdFente(q, vec2(1.42, 3.18), 0.84, vec2(0.0, -1.0)));
    return min(min(s, h), min(u, n));
  }

  float sdMot(vec3 p) {
    vec2 w = vec2(sdLettres(p.xy), abs(p.z) - uDemiProf);
    return min(max(w.x, w.y), 0.0) + length(max(w, 0.0));
  }

  /* Part du ciel vue dans la direction D, avec un cône d'ouverture 1/k : ombres et reflets doux. */
  float degage(vec3 P, vec3 D, float k, float depart, float tMax, int pas) {
    float res = 1.0;
    float t = depart;
    for (int i = 0; i < pas; i++) {
      vec3 q = P + D * t;
      float d = sdMot(q);
      res = min(res, 0.5 + 0.5 * k * d / t);
      if (res < 0.0) break;
      t += clamp(d * 0.9, 0.06, 1.6);
      if (t > tMax || q.y > 7.4) break;
    }
    res = sat(res);
    return res * res * (3.0 - 2.0 * res);
  }
`
