import * as THREE from "three"
import { DEMI_DOS, DEMI_JAQUETTE, jaquettePliante, MORS, pageReliee } from "./geometries"
import { creerMatieres, type Communs, type Palier } from "./lumiere"
import { borne, entre, hasard, lisse } from "./outils"

/** Épaisseur du bloc de pages. */
export const BLOC = 0.24
const DOS_X = -0.587

const PLI = /* glsl */ `
  uniform mat4 uCorps;
  uniform vec2 uAngles;  // ouverture restante : plat arrière, plat avant (90° = fermé)
  uniform vec3 uAncre;   // rotation du dos, x et z du milieu du dos
  uniform float uEcart;
  const float DOS = ${DEMI_DOS.toFixed(4)};
  const float MORS = ${MORS.toFixed(4)};
  varying vec3 vCarte;   // abscisse 0→1, hauteur 0→1, face
  attribute float aFace;
  float tour(float a, float t) { return t * (0.555 * min(a / DOS, 1.0) + 0.445 * smoothstep(DOS, DOS + MORS, a)); }
  void main() {
    float sens = position.x < 0.0 ? -1.0 : 1.0;
    float a = abs(position.x);
    float t = position.x < 0.0 ? uAngles.x : uAngles.y;
    float fin = min(a, DOS + MORS);
    float h = fin / 12.0;
    vec2 p = vec2(0.0);
    for (int i = 0; i < 12; i++) {
      float w = uAncre.x + sens * tour(h * (float(i) + 0.5), t);
      p += vec2(sin(w), cos(w)) * h * sens;
    }
    float w = uAncre.x + sens * tour(a, t);
    vec2 g = vec2(sin(w), cos(w));
    p += g * (a - fin) * sens + uAncre.yz + vec2(0.0, sens * uEcart);
    // Le mors : un sillon entre le dos et le plat, plus marqué livre fermé
    float e = (a - DOS - MORS * 0.55) / (MORS * 0.42);
    float creux = exp(-e * e) * 0.013 * (0.35 + 0.65 * t / 1.5708);
    float pente = -creux * 2.0 * e / (MORS * 0.42) * sens;
    vec2 k = vec2(-g.y, g.x);
    float ecart = position.z - creux * step(0.001, position.z);
    vec3 m = normalize(vec3(normal.x + (aFace < 0.5 ? pente : 0.0), normal.yz));
    vec3 n = vec3(g.x * m.x + k.x * m.z, m.y, g.y * m.x + k.y * m.z);
    vec4 q = uCorps * vec4(p.x + k.x * ecart, position.y, p.y + k.y * ecart, 1.0);
    vCarte = vec3(position.x / ${(2 * DEMI_JAQUETTE).toFixed(4)} + 0.5, position.y / 1.55 + 0.5, aFace);
    projeter(q.xyz, mat3(uCorps) * n);
  }
`

const TOILE = /* glsl */ `
  uniform sampler2D uJaquette, uGardes;
  varying vec3 vCarte;
  void main() {
    vec3 n = normalize(vN);
    vec3 v = normalize(cameraPosition - vP);
    vec2 fil = vCarte.xy * vec2(2.363, 1.55) * 4.4;
    vec4 tissu = texture2D(uToile, fil);
    Surface s;
    if (vCarte.z > 0.5 && vCarte.z < 1.5) {
      float plat = abs(vCarte.x - 0.5) * 2.363 - 0.187;
      vec3 c = texture2D(uGardes, vec2(clamp(plat, 0.0, 1.0), vCarte.y)).rgb;
      s = Surface(c * mix(0.42, 1.0, smoothstep(-0.10, 0.10, plat)), 0.0, 0.5, 0.6, 0.05, 1.0);
    } else {
      vec3 c = texture2D(uJaquette, vCarte.xy).rgb;
      n = grener(n, vP, fil, (tissu.rg - 0.5) * 0.34);
      s = Surface(c * (0.80 + 0.30 * tissu.b), 0.0, 0.9, 0.50, 0.16, 1.0);
    }
    sortir(eclairer(s, vP, n, v, ombrage(vP, 0.03)));
  }
`

const RELIURE = /* glsl */ `
  uniform mat4 uHeros;
  uniform float uSouple;  // longueur du pli près de la couture
  attribute float aFace;
  attribute vec4 iRacine;  // x, z, angle, courbure
  attribute vec4 iFeuillet; // épaisseur, page, décalage, rotation
  varying vec4 vPage;  // x, y, face, page
  varying vec2 vTranche;
  varying float vFin;
  float angle(float s) { return iRacine.z * smoothstep(0.0, uSouple, s) + iRacine.w * s; }
  void main() {
    float c = cos(iFeuillet.w), k = sin(iFeuillet.w);
    vec2 q = vec2(position.x - 0.5, position.y);
    q = vec2(c * q.x - k * q.y, k * q.x + c * q.y) + vec2(0.5, 0.0);
    float h = q.x / 10.0;
    vec2 a = vec2(0.0);
    for (int i = 0; i < 10; i++) { float w = angle(max(h * (float(i) + 0.5), 0.0)); a += vec2(cos(w), sin(w)) * h; }
    float w = angle(max(q.x, 0.0));
    vec2 g = vec2(cos(w), sin(w));
    float z = position.z * iFeuillet.x;
    vec3 p = vec3(iRacine.x + a.x - g.y * z, q.y + iFeuillet.z, iRacine.y + a.y + g.x * z);
    vec3 n = vec3(g.x * normal.x - g.y * normal.z, normal.y, g.y * normal.x + g.x * normal.z);
    if (iFeuillet.x <= 0.0) p = vec3(0.0);
    vPage = vec4(position.x, position.y / 1.5 + 0.5, aFace, iFeuillet.y);
    vTranche = vec2(iRacine.y + z, position.x + position.y);
    vFin = iFeuillet.x;
    projeter((uHeros * vec4(p, 1.0)).xyz, mat3(uHeros) * n);
  }
`

const PAGE = /* glsl */ `
  uniform sampler2D uPages;
  varying vec4 vPage;
  varying vec2 vTranche;
  varying float vFin;
  vec3 imprimee(float page, vec2 uv) {
    page = floor(page + 0.5);
    return texture2D(uPages, vec2((mod(page, 2.0) + uv.x) * 0.5, (1.0 - floor(page * 0.5) + uv.y) * 0.5)).rgb;
  }
  void main() {
    vec3 n = normalize(vN);
    vec3 v = normalize(cameraPosition - vP);
    vec3 papier = vec3(0.94, 0.925, 0.89);
    Surface s;
    if (vPage.z < 1.5) {
      float verso = step(0.5, vPage.z);
      vec2 uv = vec2(mix(vPage.x, 1.0 - vPage.x, verso), vPage.y);
      vec3 c = imprimee(mod(vPage.w + verso * 2.0, 4.0), uv);
      vec4 m = texture2D(uMatieres, uv * vec2(2.0, 3.0));
      s = Surface(papier * c * (0.965 + 0.07 * m.r), vFin < 0.003 ? 0.42 : 0.10, 0.5, 0.62, 0.05, smoothstep(-0.1, 0.16, vPage.x));
    } else {
      // Tranche : chaque feuillet se devine
      float l = texture2D(uMatieres, vec2(vTranche.x * 1.9, vTranche.y * 0.35)).b;
      s = Surface(papier * (0.62 + 0.46 * l), 0.05, 0.3, 0.7, 0.05, 0.94);
    }
    sortir(eclairer(s, vP, n, v, ombrage(vP, 0.03)));
  }
`

export type Posture = {
  /** part de la pile déjà posée, 0 → 1 */
  pile: number
  /** 1 : feuilles en vrac, 0 : bloc bien tassé */
  vrac: number
  /** jaquette : 0 à plat, 1 repliée. Dos puis plat avant. */
  dos: number
  plat: number
  /** ouverture finale en porte, 0 → 1 */
  ouvert: number
  /** 0 : pages en éventail, 1 : toutes rabattues sur les côtés */
  rabat: number
  ecart: number
  temps: number
}

export function creerLivre(
  palier: Palier,
  communs: Communs,
  images: { uPages: THREE.IUniform; uJaquette: THREE.IUniform; uGardes: THREE.IUniform },
) {
  const cahiers = palier === "high" ? 32 : 20
  const volantes = palier === "high" ? 52 : 26
  const nb = cahiers + volantes
  const uHeros = { value: new THREE.Matrix4() }
  const uCorps = { value: new THREE.Matrix4() }
  const uAngles = { value: new THREE.Vector2() }
  const uAncre = { value: new THREE.Vector3() }
  const uEcart = { value: 0 }
  const uSouple = { value: 0.22 }

  const gJaquette = jaquettePliante()
  gJaquette.instanceCount = 1
  const gPages = pageReliee(palier === "high" ? 14 : 9)
  gPages.instanceCount = nb
  const racine = new THREE.InstancedBufferAttribute(new Float32Array(nb * 4), 4).setUsage(THREE.DynamicDrawUsage)
  const feuillet = new THREE.InstancedBufferAttribute(new Float32Array(nb * 4), 4).setUsage(THREE.DynamicDrawUsage)
  gPages.setAttribute("iRacine", racine)
  gPages.setAttribute("iFeuillet", feuillet)

  const toile = creerMatieres(
    palier,
    communs,
    { uCorps, uAngles, uAncre, uEcart, uJaquette: images.uJaquette, uGardes: images.uGardes },
    PLI,
    TOILE,
  )
  const papier = creerMatieres(palier, communs, { uHeros, uSouple, uPages: images.uPages }, RELIURE, PAGE)
  const jaquette = new THREE.Mesh(gJaquette, toile.rendu)
  const pages = new THREE.Mesh(gPages, papier.rendu)
  const ombres = [new THREE.Mesh(gJaquette, toile.ombre), new THREE.Mesh(gPages, papier.ombre)]
  for (const m of [jaquette, pages, ...ombres]) m.frustumCulled = false

  const alea = hasard(80)
  const vracs = Array.from({ length: nb }, () => [alea() - 0.5, alea() - 0.5, alea() - 0.5, alea()])

  /** Même intégration que le nuanceur, pour garder le plat arrière posé sous le bloc. */
  const ancrer = (arriere: number, avant: number) => {
    const beta = arriere - Math.PI / 2
    const fin = DEMI_DOS + MORS
    let x = 0
    let z = 0
    for (let i = 0; i < 24; i++) {
      const a = (fin * (i + 0.5)) / 24
      const w = beta - arriere * (0.555 * Math.min(a / DEMI_DOS, 1) + 0.445 * lisse(DEMI_DOS, fin, a))
      x -= (Math.sin(w) * fin) / 24
      z -= (Math.cos(w) * fin) / 24
    }
    uAngles.value.set(arriere, avant)
    // Fermé, la charnière arrière est toujours au même endroit
    uAncre.value.set(beta, DOS_X + 0.117 - x, -BLOC / 2 - z)
  }

  return {
    jaquette,
    pages,
    ombres,
    uHeros,
    uCorps,
    maj(p: Posture) {
      const phi = 1.66 * p.ouvert
      if (p.ouvert > 0) {
        uAngles.value.setScalar(Math.PI / 2 - phi)
        uAncre.value.set(0, DOS_X, 0)
      } else ancrer((p.dos * Math.PI) / 2, (p.plat * Math.PI) / 2)
      uEcart.value = p.ecart
      const arrondi = 0.035 * p.dos * (1 - p.ouvert)
      const base = entre(-0.5, -0.555, p.ouvert)
      const mini = phi * (0.02 + 0.86 * p.rabat)
      for (let i = 0; i < nb; i++) {
        const [a, b, c, d] = vracs[i]
        if (i < cahiers) {
          const zeta = ((i + 0.5) / cahiers) * 2 - 1
          const plein = borne(p.pile * cahiers - i)
          const cote = Math.sign(zeta)
          const angle = cote * entre(mini, phi, 0.72 + 0.28 * Math.abs(zeta))
          const z = (zeta * BLOC) / 2 - ((1 - plein) * BLOC) / cahiers / 2
          racine.setXYZW(
            i,
            base - arrondi * (1 - zeta * zeta) + a * 0.07 * p.vrac,
            z * (1 + 0.45 * p.ouvert) + cote * p.ecart,
            angle,
            -cote * 0.16 * p.ouvert,
          )
          feuillet.setXYZW(i, plein > 0 ? (BLOC / cahiers) * plein : 0, i === cahiers - 1 ? 0 : (i * 5 + 2) % 4, b * 0.07 * p.vrac, c * 0.07 * p.vrac)
        } else {
          const j = i - cahiers
          const cote = j % 2 ? 1 : -1
          const r = (Math.floor(j / 2) + 0.5) / (volantes / 2)
          const souffle = 0.05 * Math.sin(p.temps * 1.3 + d * 6.3) * p.ouvert
          const angle = cote * (entre(mini, mini + (phi - mini) * 0.76, Math.pow(r, 0.9)) + souffle)
          racine.setXYZW(i, base, cote * (0.003 + 0.05 * r * p.ouvert + p.ecart), angle, cote * (0.34 * Math.sin(p.ouvert * Math.PI) - 0.42 * p.ouvert * (1 - r) + souffle * 2))
          feuillet.setXYZW(i, p.ouvert > 0.004 ? 0.0012 : 0, (j * 3 + 1) % 4, 0, 0)
        }
      }
      racine.needsUpdate = feuillet.needsUpdate = true
    },
    liberer() {
      gJaquette.dispose()
      gPages.dispose()
      for (const m of [toile, papier]) {
        m.rendu.dispose()
        m.ombre.dispose()
      }
    },
  }
}
