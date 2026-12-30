import * as THREE from "three"
import { rendreDansTexture } from "../rendu"
import { BLEU, ROSE } from "./images"
import { fidele, hasard } from "./outils"

export type Palier = "high" | "low"

const uniforme = <T>(value: T) => ({ value })

/** Réglages partagés par toutes les matières : un seul objet, modifié une fois par image. */
export function creerCommuns(matieres: THREE.Texture, toile: THREE.Texture) {
  return {
    uTemps: uniforme(0),
    uAspect: uniforme(1.6),
    uFond: uniforme(fidele(BLEU)),
    uFondClair: uniforme(fidele("#3D58FA")),
    uFondSombre: uniforme(fidele("#1525A6")),
    /** centre du halo (écran), étendue, force */
    uHalo: uniforme(new THREE.Vector4(0, 0, 0.8, 0.6)),
    uNuit: uniforme(0),
    /** lueur du départ : largeur, hauteur, force, remontée */
    uLueur: uniforme(new THREE.Vector4(0.2, 0.5, 0, 0)),
    uSoleil: uniforme(new THREE.Vector3(0.66, 0.78, 0.5).normalize()),
    uCle: uniforme(new THREE.Color(1.66, 1.57, 1.45)),
    uAmbHaut: uniforme(new THREE.Color(0.27, 0.31, 0.6)),
    uAmbBas: uniforme(new THREE.Color(0.06, 0.09, 0.42)),
    uOmbre: uniforme<THREE.Texture | null>(null),
    uOmbreMat: uniforme(new THREE.Matrix4()),
    /** largeur couverte, profondeur couverte (unités du monde), taille en texels, force */
    uOmbreInfo: uniforme(new THREE.Vector4(10, 24, 1024, 0.9)),
    /** milieu de la barre et demi-longueur */
    uBarre: uniforme(new THREE.Vector4(0, 2.7, 0.3, 1.7)),
    uBarreCouleur: uniforme(new THREE.Color(ROSE)),
    uBarreForce: uniforme(0),
    /** foyer orange : pied de la colonne de lumière, demi-hauteur */
    uFoyer: uniforme(new THREE.Vector4(0, 0, 0, 1)),
    uFoyerForce: uniforme(0),
    /** contact au sol : centre x, z et demi-côtés */
    uContact: uniforme(new THREE.Vector4(0, 0, 0.5, 0.75)),
    uContactForce: uniforme(0),
    /** distance où la brume commence, distance où elle a tout avalé */
    uBrume: uniforme(new THREE.Vector2(16, 44)),
    uMatieres: uniforme(matieres),
    uToile: uniforme(toile),
  }
}

export type Communs = ReturnType<typeof creerCommuns>

export const SOMMET_COMMUN = /* glsl */ `
  varying vec3 vP;
  varying vec3 vN;
  varying vec3 vEcran;

  vec3 tourner(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }

  void projeter(vec3 p, vec3 n) {
    vP = p;
    vN = n;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    vEcran = gl_Position.xyw;
  }
`

/** Le même sommet, pour la carte d'ombre : seule la profondeur compte. */
export const SOMMET_OMBRE = /* glsl */ `
  varying float vZ;
  vec3 tourner(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  void projeter(vec3 p, vec3 n) {
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    vZ = gl_Position.z;
  }
`

export const FRAGMENT_OMBRE = /* glsl */ `
  varying float vZ;
  void main() {
    float dx = dFdx(vZ);
    float dy = dFdy(vZ);
    gl_FragColor = vec4(vZ, vZ * vZ + 0.25 * min(dx * dx + dy * dy, 4e-4), 0.0, 1.0);
  }
`

export const FRAGMENT_COMMUN = /* glsl */ `
  #define PI 3.14159265
  varying vec3 vP;
  varying vec3 vN;
  varying vec3 vEcran;
  uniform float uTemps, uAspect, uNuit, uBarreForce, uFoyerForce;
  uniform vec3 uFond, uFondClair, uFondSombre, uSoleil, uCle, uAmbHaut, uAmbBas, uBarreCouleur;
  uniform vec4 uHalo, uLueur, uOmbreInfo, uBarre, uFoyer;
  uniform vec2 uBrume;
  uniform mat4 uOmbreMat;
  uniform sampler2D uOmbre, uMatieres, uToile;

  float brouille(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

  // Rampe de la porte : braise, orange Shun, pêche.
  vec3 feu(float k) {
    vec3 c = mix(vec3(0.090, 0.006, 0.012), vec3(1.0, 0.082, 0.007), smoothstep(0.05, 0.55, k));
    c = mix(c, vec3(1.02, 0.21, 0.045), smoothstep(0.5, 0.85, k));
    return mix(c, vec3(1.25, 0.66, 0.33), smoothstep(0.85, 1.35, k));
  }

  // La chambre : un seul bleu, plus clair derrière le sujet, plus profond aux bords. Sol et murs s'y confondent.
  vec3 fond(vec2 e) {
    vec2 q = (e - uHalo.xy) * vec2(uAspect, 1.0);
    vec3 c = mix(uFond, uFondClair, exp(-dot(q, q) * uHalo.z) * uHalo.w);
    c = mix(c, uFondSombre, smoothstep(0.75, 1.75, length(e * vec2(0.92, 1.06))) * 0.75);
    c = mix(c, vec3(0.0105, 0.0125, 0.060), uNuit);
    if (uLueur.z > 0.0) {
      vec2 g = vec2(e.x * uAspect, e.y + 1.0 - uLueur.w);
      float d = length(vec2(g.x / uLueur.x, g.y / uLueur.y));
      float k = exp(-d * d * 0.9) * uLueur.z;
      c = mix(c, feu(k), smoothstep(0.0, 0.16, k));
    }
    // Trame fine : évite les marches dans les dégradés
    float n = brouille(gl_FragCoord.xy) - 0.5;
    return c + n * 0.0085 * pow(max(c, vec3(0.002)), vec3(0.58));
  }

  vec2 moments(vec2 uv, float niveau) { return textureLod(uOmbre, uv, niveau).rg; }

  float tchebychev(vec2 m, float z) {
    float v = max(m.y - m.x * m.x, VARIANCE_MIN);
    float d = max(z - m.x, 0.0);
    return v / (v + d * d);
  }

  // Ombre d'une grande source : nette au contact, de plus en plus floue avec la distance.
  float ombrage(vec3 p, float biais) {
    vec3 c = (uOmbreMat * vec4(p, 1.0)).xyz;
    vec2 b = smoothstep(vec2(0.0), vec2(0.06), c.xy) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - c.xy);
    float dedans = b.x * b.y * uOmbreInfo.w;
    if (dedans <= 0.0) return 1.0;
    float z = c.z - biais * 2.0 / uOmbreInfo.y;
    float r = 0.42 / uOmbreInfo.x;
    float niveau = log2(r * uOmbreInfo.z);
    vec2 m = 0.25 * (moments(c.xy + vec2(r, 0.3 * r), niveau) + moments(c.xy + vec2(-0.3 * r, r), niveau)
      + moments(c.xy + vec2(-r, -0.3 * r), niveau) + moments(c.xy + vec2(0.3 * r, -r), niveau));
    float libre = tchebychev(m, z);
    if (libre > 0.995) return 1.0;
    float obstacle = (m.x - libre * z) / (1.0 - libre);
    float flou = clamp((z - obstacle) * uOmbreInfo.y * 0.5 * 0.2, 0.012, 0.75) / uOmbreInfo.x;
    niveau = max(0.0, log2(flou * uOmbreInfo.z) - 0.9);
    float a = brouille(gl_FragCoord.xy) * 6.2831;
    m = vec2(0.0);
    for (int i = 0; i < PRISES; i++) {
      float t = float(i);
      float w = a + t * 2.39996;
      m += moments(c.xy + sqrt((t + 0.5) / float(PRISES)) * flou * vec2(cos(w), sin(w)), niveau);
    }
    return mix(1.0, smoothstep(0.16, 1.0, tchebychev(m / float(PRISES), z)), dedans);
  }

  vec3 ambiance(vec3 n) {
    return mix(uAmbBas, uAmbHaut, smoothstep(-0.9, 1.0, n.y + 0.35 * n.z)) * mix(1.0, 0.16, uNuit);
  }

  // Trait de lumière rose : une ligne, donc une chute douce.
  vec3 barre(vec3 p, vec3 n, float transl) {
    if (uBarreForce <= 0.0) return vec3(0.0);
    vec3 d = vec3(clamp(p.x, uBarre.x - uBarre.w, uBarre.x + uBarre.w), uBarre.yz) - p;
    float r2 = dot(d, d);
    float nl = dot(n, d) / sqrt(r2 + 1e-5);
    return uBarreCouleur * uBarreForce * (max(nl, 0.0) + transl * max(-nl, 0.0) + 0.12) * 0.11 / (0.012 + r2);
  }

  vec3 foyer(vec3 p, vec3 n, float transl) {
    if (uFoyerForce <= 0.0) return vec3(0.0);
    vec3 d = vec3(uFoyer.x, clamp(p.y, uFoyer.y - uFoyer.w, uFoyer.y + uFoyer.w), uFoyer.z) - p;
    float r2 = dot(d, d);
    float nl = dot(n, d) / sqrt(r2 + 1e-5);
    float r = sqrt(r2);
    vec3 teinte = mix(vec3(1.0, 0.40, 0.14), vec3(1.0, 0.085, 0.010), smoothstep(0.1, 1.7, r));
    return teinte * uFoyerForce * (clamp(nl * 0.8 + 0.2, 0.0, 1.0) + transl * clamp(-nl * 0.8 + 0.2, 0.0, 1.0)) / (0.16 + r2 * 1.5);
  }

  struct Surface { vec3 teinte; float transl; float lustre; float rugosite; float velours; float ao; };

  vec3 eclairer(Surface s, vec3 p, vec3 n, vec3 v, float ombre) {
    float nl = dot(n, uSoleil);
    vec3 cle = uCle * ombre * (1.0 - 0.93 * uNuit);
    vec3 lum = cle * (clamp((nl + 0.1) / 1.1, 0.0, 1.0) + s.transl * clamp(-nl, 0.0, 1.0) * vec3(1.0, 0.86, 0.84));
    vec3 amb = ambiance(n);
    lum += (amb + s.transl * 0.45 * ambiance(-n)) * s.ao;
    lum += barre(p, n, s.transl) + foyer(p, n, s.transl);
    vec3 c = s.teinte * lum;
    float nv = max(dot(n, v), 0.02);
    float nl0 = max(nl, 0.0);
    vec3 h = normalize(uSoleil + v);
    float a = s.rugosite * s.rugosite;
    float nh = max(dot(n, h), 0.0);
    float q = nh * nh * (a * a - 1.0) + 1.0;
    float f = 0.04 + 0.96 * pow(1.0 - max(dot(h, v), 0.0), 5.0);
    c += cle * nl0 * s.lustre * f * a * a / (PI * q * q) * 0.25 / (mix(nl0, 1.0, a) * mix(nv, 1.0, a));
    c += amb * s.velours * pow(1.0 - nv, 3.0) * s.ao;
    return c;
  }

  // Normale perturbée par une carte, sans tangentes : le repère vient des dérivées.
  vec3 grener(vec3 n, vec3 p, vec2 uv, vec2 pente) {
    vec3 px = dFdx(p), py = dFdy(p);
    vec2 ux = dFdx(uv), uy = dFdy(uv);
    vec3 a = cross(py, n), b = cross(n, px);
    vec3 t = a * ux.x + b * uy.x;
    vec3 s = a * ux.y + b * uy.y;
    float k = inversesqrt(max(max(dot(t, t), dot(s, s)), 1e-12));
    return normalize(n + (t * pente.x + s * pente.y) * k);
  }

  void sortir(vec3 c) {
    vec2 e = vEcran.xy / vEcran.z;
    float d = distance(cameraPosition, vP);
    float k = smoothstep(uBrume.x, uBrume.y, d);
    gl_FragColor = vec4(mix(c, fond(e), k), 1.0);
  }
`

/** Matière de rendu et matière d'ombre, avec le même déplacement des sommets. */
export function creerMatieres(
  palier: Palier,
  communs: Communs,
  uniformes: Record<string, THREE.IUniform>,
  sommet: string,
  fragment: string,
  options: THREE.ShaderMaterialParameters = {},
) {
  const defines = {
    PRISES: palier === "high" ? 8 : 3,
    VARIANCE_MIN: palier === "high" ? "4e-7" : "9e-6",
  }
  const rendu = new THREE.ShaderMaterial({
    defines,
    uniforms: { ...communs, ...uniformes },
    vertexShader: SOMMET_COMMUN + sommet,
    fragmentShader: FRAGMENT_COMMUN + fragment,
    ...options,
  })
  const ombre = new THREE.ShaderMaterial({
    uniforms: { ...uniformes, uTemps: communs.uTemps },
    vertexShader: SOMMET_OMBRE + sommet,
    fragmentShader: FRAGMENT_OMBRE,
    side: THREE.DoubleSide,
    blending: THREE.NoBlending,
  })
  return { rendu, ombre }
}

const reglerTuile = (t: THREE.DataTexture) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 8
  t.needsUpdate = true
  return t
}

/** Bruit de valeur qui se répète sans couture. */
function bruitTuilable(taille: number, cases: number, alea: () => number) {
  const g = new Float32Array(cases * cases).map(() => alea())
  return (x: number, y: number) => {
    const u = (x / taille) * cases
    const v = (y / taille) * cases
    const i = Math.floor(u)
    const j = Math.floor(v)
    const a = u - i
    const b = v - j
    const s = a * a * (3 - 2 * a)
    const t = b * b * (3 - 2 * b)
    const l = (ii: number, jj: number) => g[(ii % cases) + (jj % cases) * cases]
    return (l(i, j) * (1 - s) + l(i + 1, j) * s) * (1 - t) + (l(i, j + 1) * (1 - s) + l(i + 1, j + 1) * s) * t
  }
}

/** R : grain du papier, V : fibres vues à contre-jour, B : tranche des pages (feuilles empilées selon x). */
export function textureMatieres() {
  const n = 256
  const alea = hasard(71)
  const gros = bruitTuilable(n, 9, alea)
  const moyen = bruitTuilable(n, 34, alea)
  const fin = bruitTuilable(n, 110, alea)
  const feuillets = new Float32Array(n)
  let f = 0.5
  for (let i = 0; i < n; i++) {
    if (alea() < 0.62) f = alea()
    feuillets[i] = f
  }
  const d = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const k = (y * n + x) * 4
      d[k] = 255 * (0.5 * fin(x, y) + 0.3 * alea() + 0.2 * moyen(x, y))
      d[k + 1] = 255 * (0.5 * gros(x, y) + 0.32 * moyen(x, y) + 0.18 * fin(x, y))
      const onde = Math.round(gros(x, y) * 5)
      d[k + 2] = 255 * (0.74 * feuillets[(x + onde) % n] + 0.26 * fin(x, (y * 4) % n))
      d[k + 3] = 255
    }
  }
  return reglerTuile(new THREE.DataTexture(d, n, n))
}

/** Toile de reliure : fils croisés, un peu irréguliers. RV : pente, B : relief. */
export function textureToile() {
  const n = 256
  const fils = 32
  const pas = n / fils
  const alea = hasard(19)
  const grosseurX = new Float32Array(fils).map(() => 0.75 + alea() * 0.5)
  const grosseurY = new Float32Array(fils).map(() => 0.75 + alea() * 0.5)
  const usure = bruitTuilable(n, 21, alea)
  const h = new Float32Array(n * n)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = Math.floor(x / pas)
      const j = Math.floor(y / pas)
      const u = ((x + 0.5) / pas - i) * 2 - 1
      const v = ((y + 0.5) / pas - j) * 2 - 1
      const chaine = grosseurX[i] * Math.cos(u * 1.45) * (0.72 + 0.28 * Math.cos(v * 1.57))
      const trame = grosseurY[j] * Math.cos(v * 1.45) * (0.72 + 0.28 * Math.cos(u * 1.57))
      h[y * n + x] = ((i + j) % 2 ? chaine + 0.25 * trame : trame + 0.25 * chaine) * (0.8 + 0.4 * usure(x, y))
    }
  }
  const d = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const k = (y * n + x) * 4
      const dx = h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)]
      const dy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]
      d[k] = 127.5 - 127.5 * Math.max(-1, Math.min(1, dx * 0.9))
      d[k + 1] = 127.5 - 127.5 * Math.max(-1, Math.min(1, dy * 0.9))
      d[k + 2] = 255 * Math.min(1, h[y * n + x] * 0.7)
      d[k + 3] = 255
    }
  }
  return reglerTuile(new THREE.DataTexture(d, n, n))
}

/** Carte d'ombre à deux moments, vue depuis la lumière principale. */
export function creerOmbre(palier: Palier, communs: Communs) {
  const taille = palier === "high" ? 2048 : 768
  const cible = new THREE.WebGLRenderTarget(taille, taille, {
    type: palier === "high" ? THREE.FloatType : THREE.HalfFloatType,
    format: THREE.RGFormat,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: true,
    depthBuffer: true,
  })
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(1, 1, 1)
  scene.matrixWorldAutoUpdate = false
  const portee = 34
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, portee)
  const biais = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 1, 0, 0, 0, 0, 1)
  communs.uOmbre.value = cible.texture
  communs.uOmbreInfo.value.set(10, portee, taille, 0.9)

  return {
    scene,
    rendre(gl: THREE.WebGLRenderer, x: number, y: number, z: number, demi: number, force: number) {
      const l = communs.uSoleil.value
      camera.left = camera.bottom = -demi
      camera.right = camera.top = demi
      camera.updateProjectionMatrix()
      camera.position.set(x + l.x * portee * 0.5, y + l.y * portee * 0.5, z + l.z * portee * 0.5)
      camera.lookAt(x, y, z)
      camera.updateMatrixWorld()
      communs.uOmbreMat.value.multiplyMatrices(biais, camera.projectionMatrix).multiply(camera.matrixWorldInverse)
      communs.uOmbreInfo.value.x = demi * 2
      communs.uOmbreInfo.value.w = force
      rendreDansTexture(gl, scene, camera, cible)
    },
    liberer: () => cible.dispose(),
  }
}
