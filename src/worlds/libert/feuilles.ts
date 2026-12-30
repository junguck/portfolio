import * as THREE from "three"
import { feuille } from "./geometries"
import { creerMatieres, type Communs, type Palier } from "./lumiere"
import { borne, entre, hasard, lisse, type Cles } from "./outils"

const SOMMET = /* glsl */ `
  attribute vec3 iPos;
  attribute vec4 iQuat;
  attribute vec4 iPli;   // courbure, onde, phase, direction du pli
  attribute vec4 iEtat;  // impression, page, échelle, filigrane
  varying vec2 vUv;
  varying vec4 vEtat;
  float angle(float s) { return iPli.x * s + iPli.y * sin(s * 4.4 - iPli.z); }
  void main() {
    vUv = uv;
    vEtat = iEtat;
    // Le papier ne s'étire pas : il s'enroule selon une direction, on intègre l'angle le long du pli.
    vec2 d = vec2(cos(iPli.w), sin(iPli.w));
    float s = dot(position.xy, d);
    float t = dot(position.xy, vec2(-d.y, d.x));
    float h = s / 8.0;
    vec2 a = vec2(0.0);
    for (int i = 0; i < 8; i++) { float w = angle(h * (float(i) + 0.5)); a += vec2(cos(w), sin(w)) * h; }
    float w = angle(s);
    vec3 p = vec3(d * a.x + vec2(-d.y, d.x) * t, a.y) * iEtat.z;
    vec3 n = vec3(-d * sin(w), cos(w));
    projeter(iPos + tourner(iQuat, p), tourner(iQuat, n));
  }
`

const FRAGMENT = /* glsl */ `
  uniform sampler2D uPages;
  varying vec2 vUv;
  varying vec4 vEtat;
  float cadre(vec2 p, vec2 a, vec2 b) {
    vec2 q = smoothstep(a - 0.006, a + 0.006, p) * (1.0 - smoothstep(b - 0.006, b + 0.006, p));
    return q.x * q.y;
  }
  void main() {
    vec3 n = normalize(vN);
    if (!gl_FrontFacing) n = -n;
    vec3 v = normalize(cameraPosition - vP);
    vec4 m = texture2D(uMatieres, vUv * vec2(2.0, 3.0));
    float page = floor(vEtat.y + 0.5);
    vec3 encre = texture2D(uPages, vec2((mod(page, 2.0) + vUv.x) * 0.5, (1.0 - floor(page * 0.5) + vUv.y) * 0.5)).rgb;
    if (!gl_FrontFacing) encre = mix(vec3(1.0), encre, 0.16);

    // Le trait passe : au-dessus (feuille seule) ou en dessous (la nuée), le texte est là.
    float imprime = clamp(vEtat.x, 0.0, 1.0);
    float frais = 0.0;
    if (vEtat.x > 1.5) {
      float d = vEtat.x > 2.5 ? vP.y - uBarre.y : uBarre.y - vP.y;
      imprime = smoothstep(0.0, 0.012, d);
      frais = exp(-max(d, 0.0) / 0.20) * imprime * uBarreForce;
    }
    vec3 papier = vec3(0.94, 0.93, 0.905) * (0.965 + 0.07 * m.r);
    float transl = 0.40 + 0.16 * (m.g - 0.5);
    if (vEtat.w > 0.0) {
      vec2 q = (vUv - vec2(0.5)) * vec2(1.0, 1.5) * 190.0 + vec2(38.0, 50.0);
      float l = cadre(q / 100.0, vec2(0.0), vec2(0.28, 1.0)) * (1.0 - cadre(q / 100.0, vec2(-0.1, 0.81), vec2(0.4, 0.86))) * (1.0 - cadre(q / 100.0, vec2(-0.1, 0.735), vec2(0.4, 0.76)));
      l += cadre(q / 100.0, vec2(0.31, 0.0), vec2(0.76, 0.28)) * (1.0 - cadre(q / 100.0, vec2(0.60, -0.1), vec2(0.65, 0.4)));
      papier *= 1.0 - 0.10 * l * vEtat.w;
      transl += 0.3 * l * vEtat.w;
    }
    vec3 teinte = papier * mix(vec3(1.0), encre, imprime);
    Surface s = Surface(teinte, transl, 0.5, 0.62, 0.05, 1.0);
    vec3 c = eclairer(s, vP, n, v, ombrage(vP, 0.03));
    c += uBarreCouleur * (1.0 - dot(encre, vec3(0.3333))) * frais * 1.7;
    sortir(c);
  }
`

/** Trajet de la nuée : [instant, x, y, z, rayon]. La fin du trajet file vite, le début plane. */
const TRAJET_LARGE: Cles = [
  [0, 17, 12, -46, 5.5],
  [0.2, 7, 10.5, -31, 5],
  [0.44, -8, 7.6, -17, 3.6],
  [0.64, -5.6, 5.0, -4.6, 2.3],
  [0.8, -1.7, 5.4, 0.5, 1.8],
  [0.88, 0, 4.7, 0.1, 1.3],
  [0.94, 0, 2.7, 0, 1.0],
  [0.975, 0, 1.05, 0, 0.3],
  [1, 0, 0, 0, 0.03],
]
const TRAJET_HAUT: Cles = [
  [0, 9, 17, -48, 5],
  [0.22, 5, 13, -32, 4.4],
  [0.44, -5, 9.0, -18, 3.0],
  [0.64, -2.8, 5.6, -5, 1.7],
  [0.8, -0.6, 5.2, 1.2, 1.0],
  [0.88, 0.2, 4.4, 0.6, 0.6],
  [0.94, 0, 2.7, 0, 0.5],
  [0.975, 0, 1.05, 0, 0.2],
  [1, 0, 0, 0, 0.03],
]

const FINESSE = 512

/** Spline de Catmull-Rom à instants libres, échantillonnée une fois pour toutes. */
function tabuler(cles: Cles) {
  const table = new Float32Array((FINESSE + 1) * 4)
  const n = cles.length
  const pente = (i: number, c: number) => {
    const a = cles[Math.max(0, i - 1)]
    const b = cles[Math.min(n - 1, i + 1)]
    return (b[c] - a[c]) / (b[0] - a[0])
  }
  for (let k = 0; k <= FINESSE; k++) {
    const t = k / FINESSE
    let i = 0
    while (i < n - 2 && t > cles[i + 1][0]) i++
    const h = cles[i + 1][0] - cles[i][0]
    const u = (t - cles[i][0]) / h
    for (let c = 1; c <= 4; c++) {
      table[k * 4 + c - 1] =
        (2 * u ** 3 - 3 * u * u + 1) * cles[i][c] +
        (u ** 3 - 2 * u * u + u) * h * pente(i, c) +
        (3 * u * u - 2 * u ** 3) * cles[i + 1][c] +
        (u ** 3 - u * u) * h * pente(i + 1, c)
    }
  }
  return table
}

export type Vol = {
  temps: number
  /** défilement continu de la chaîne */
  flux: number
  /** 0 → 1 : la nuée se déroule depuis le lointain */
  tete: number
  /** 0 → 1 : les dernières feuilles rentrent */
  queue: number
  /** hauteur du dessus de la pile */
  pile: number
  /** 0 → 1 : chute de la première feuille sur la pile */
  chute: number
  agitation: number
  haut: boolean
}

export function creerFeuilles(palier: Palier, communs: Communs, pages: THREE.IUniform) {
  const nb = palier === "high" ? 300 : 130
  const geometrie = palier === "high" ? feuille(8, 14) : feuille(5, 9)
  geometrie.instanceCount = nb
  const attribut = (nom: string, taille: number) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(nb * taille), taille)
    a.setUsage(THREE.DynamicDrawUsage)
    geometrie.setAttribute(nom, a)
    return a
  }
  const aPos = attribut("iPos", 3)
  const aQuat = attribut("iQuat", 4)
  const aPli = attribut("iPli", 4)
  const aEtat = attribut("iEtat", 4)
  const matieres = creerMatieres(palier, communs, { uPages: pages }, SOMMET, FRAGMENT, { side: THREE.DoubleSide })
  const maillage = new THREE.Mesh(geometrie, matieres.rendu)
  const ombre = new THREE.Mesh(geometrie, matieres.ombre)
  maillage.frustumCulled = ombre.frustumCulled = false

  const alea = hasard(1866)
  const graines = Array.from({ length: nb }, (_, i) => {
    const r = Math.sqrt(alea())
    const a = alea() * Math.PI * 2
    return {
      phase: (i + alea() * 0.8) / nb,
      a: Math.cos(a) * r,
      b: Math.sin(a) * r,
      f: 0.75 + alea() * 0.6,
      g: alea() * 6.283,
      h: alea() * 6.283,
      k: alea() * 2 - 1,
      tour1: 0.12 + alea() * 0.3,
      tour2: 0.5 + alea() * 0.22,
      axe: alea() < 0.5,
      page: [2, 1, 2, 3, 0, 2, 1][Math.floor(alea() * 7)],
    }
  })

  const large = tabuler(TRAJET_LARGE)
  const haut = tabuler(TRAJET_HAUT)
  const T = new THREE.Vector3()
  const B = new THREE.Vector3()
  const N = new THREE.Vector3()
  const M = new THREE.Matrix4()
  const Q = new THREE.Quaternion()
  const R = new THREE.Quaternion()
  const F = new THREE.Quaternion()
  const E = new THREE.Euler()
  const POSEE = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)
  const X = new THREE.Vector3(1, 0, 0)
  const Y = new THREE.Vector3(0, 1, 0)

  const ecrire = (i: number, x: number, y: number, z: number, q: THREE.Quaternion) => {
    aPos.setXYZ(i, x, y, z)
    aQuat.setXYZW(i, q.x, q.y, q.z, q.w)
  }

  /** La première feuille : seule, puis imprimée, puis posée. */
  const seule = (v: Vol) => {
    const t = v.temps
    const c = v.chute
    if (c >= 1) return aEtat.setXYZW(0, 1, 1, 0, 0)
    const calme = 1 - lisse(0, 0.3, c)
    E.set(0.05 * Math.sin(t * 0.6) * calme - 0.04, (-0.16 + 0.11 * Math.sin(t * 0.43)) * calme, 0.035 * Math.sin(t * 0.37 + 1) * calme)
    Q.setFromEuler(E).slerp(POSEE, lisse(0.25, 0.95, c))
    const y = entre(1.9 + 0.045 * Math.sin(t * 0.8) * calme, v.pile + 0.01, c * c * (2 - c))
    ecrire(0, 0.16 * Math.sin(c * Math.PI), y, 0.5 * Math.sin(c * Math.PI), Q)
    aPli.setXYZW(0, 0.34 + 0.1 * Math.sin(t * 0.7) + 0.5 * Math.sin(c * Math.PI), 0.16 * (1 - c), t * 0.9, 1.05 + 0.14 * Math.sin(t * 0.31))
    aEtat.setXYZW(0, c > 0.01 ? 1 : 3, 1, 1, 1)
  }

  return {
    maillage,
    ombre,
    maj(v: Vol) {
      seule(v)
      const table = v.haut ? haut : large
      const t = v.temps
      for (let i = 1; i < nb; i++) {
        const g = graines[i]
        // Le flot accélère vers la fin : les feuilles s'espacent avant de passer sous le trait
        const brut = Math.min(((g.phase + v.flux) % 1) * v.tete + v.queue, 1)
        const u = 0.72 * brut + 0.28 * Math.pow(brut, 7)
        if (u >= 0.9999 || v.tete <= 0.001) {
          aEtat.setXYZW(i, 0, 0, 0, 0)
          continue
        }
        const k = Math.min(u * FINESSE, FINESSE - 1.001)
        const j = Math.floor(k) * 4
        const w = k - Math.floor(k)
        const px = entre(table[j], table[j + 4], w)
        const py = entre(table[j + 1], table[j + 5], w)
        const pz = entre(table[j + 2], table[j + 6], w)
        const rayon = entre(table[j + 3], table[j + 7], w)
        T.set(table[j + 4] - table[j], table[j + 5] - table[j + 1], table[j + 6] - table[j + 2]).normalize()
        const vertical = lisse(0.62, 0.86, u)
        N.set(0, 1 - vertical, vertical + 0.001)
        B.crossVectors(N, T).normalize()
        N.crossVectors(T, B)

        // Place dans la nuée : un ruban qui se tord, plus large que haut
        const torsion = u * 5.2 + t * 0.09
        const ca = Math.cos(torsion)
        const sa = Math.sin(torsion)
        const plat = entre(0.42, 0.38, vertical)
        const a = g.a * ca - g.b * plat * sa
        const b = g.a * sa * plat + g.b * plat * ca
        const vol = 1 - lisse(0.8, 0.93, u)
        const pose = lisse(0.955, 0.995, u)
        const battement = t * 2.1 * g.f + g.g
        const derive = Math.sin(t * 0.5 * g.f + g.h)
        const x = px + (B.x * a + N.x * b) * rayon + derive * 0.35 * vol
        let y = py + (B.y * a + N.y * b) * rayon + (Math.sin(t * 0.7 + g.g) * 0.3 - Math.cos(battement) * 0.1) * vol
        const z = pz + (B.z * a + N.z * b) * rayon + Math.cos(t * 0.43 * g.f + g.h) * 0.3 * vol
        y += v.pile * lisse(0.93, 1, u)
        y = Math.max(y, v.pile + 0.02)

        // En vol : l'envergure est le grand côté. Roulis, tangage, et deux vrais retournements par trajet.
        M.makeBasis(T, B, N)
        Q.setFromRotationMatrix(M)
        const roulis = 0.75 * Math.sin(t * 0.55 * g.f + g.g + u * 9) + 0.5 * g.k
        R.setFromAxisAngle(X, roulis + (g.axe ? Math.PI * 2 * lisse(g.tour1, g.tour1 + 0.07, u) : 0))
        Q.multiply(R)
        const tangage = 0.42 * Math.sin(battement * 0.5 + g.h) + Math.PI * 2 * lisse(g.tour2, g.tour2 + 0.055, u)
        R.setFromAxisAngle(Y, tangage)
        Q.multiply(R)
        // Sous le trait : la feuille se redresse face à nous
        if (vertical > 0) {
          const jeu = 1 - pose
          E.set((0.2 * Math.sin(t * 0.9 * g.f + g.g) - 0.1) * jeu, 0.34 * Math.sin(t * 0.6 * g.f + g.h) * jeu, (0.1 * g.k + 0.07 * derive) * jeu)
          F.setFromEuler(E)
          Q.slerp(F, lisse(0.76, 0.9, u))
          if (pose > 0) Q.slerp(POSEE, pose)
        }
        ecrire(i, x, y, z, Q)
        const aile = 0.35 + 0.75 * Math.sin(battement) * (0.5 + 0.5 * Math.sin(t * 0.31 + g.h))
        aPli.setXYZW(
          i,
          entre(aile, 0.25 + 0.5 * g.k, 1 - vol) * (1 + 0.5 * v.agitation) * (1 - pose) + 0.9 * Math.sin(pose * Math.PI),
          (0.24 + 0.2 * v.agitation) * (1 - pose),
          t * 3.1 * g.f + g.g,
          1.571 + 0.5 * Math.sin(t * 0.27 + g.h) * (1 - 0.6 * lisse(0.8, 0.93, u)),
        )
        aEtat.setXYZW(i, u < 0.87 ? 0 : u > 0.985 ? 1 : 2, g.page, borne(u / 0.04), 0)
      }
      aPos.needsUpdate = aQuat.needsUpdate = aPli.needsUpdate = aEtat.needsUpdate = true
    },
    liberer() {
      geometrie.dispose()
      matieres.rendu.dispose()
      matieres.ombre.dispose()
    },
  }
}
