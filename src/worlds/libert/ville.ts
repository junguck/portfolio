import * as THREE from "three"
import { livreFerme } from "./geometries"
import { BLEU, COUVERTURES, ENCRE, NUIT, ROSE, ROSE_PALE } from "./images"
import { creerMatieres, type Communs, type Palier } from "./lumiere"
import { hasard, lisse, lourd } from "./outils"

const SOMMET = /* glsl */ `
  attribute vec3 aCoin, aDecal, aUv;
  attribute vec3 iPos, iDemi, iTeinte, iEncre;
  attribute vec4 iQuat;
  attribute vec2 iMotif;  // couverture illustrée (−1 : toile unie), dos
  varying vec3 vUv;
  varying vec3 vLocal;
  varying vec3 vDemi;
  varying vec3 vTeinte;
  varying vec3 vEncre;
  varying vec2 vMotif;
  void main() {
    vec3 p = aCoin * iDemi + aDecal;
    vUv = aUv; vLocal = p; vDemi = iDemi; vTeinte = iTeinte; vEncre = iEncre; vMotif = iMotif;
    projeter(iPos + tourner(iQuat, p), tourner(iQuat, normal));
  }
`

const FRAGMENT = /* glsl */ `
  uniform sampler2D uCouvertures, uDos;
  varying vec3 vUv;
  varying vec3 vLocal;
  varying vec3 vDemi;
  varying vec3 vTeinte;
  varying vec3 vEncre;
  varying vec2 vMotif;
  float titre(float long_, float haut) {
    return texture2D(uDos, vec2(long_, 1.0 - (floor(vMotif.y + 0.5) + 1.0 - clamp(haut, 0.02, 0.98)) / 16.0)).r;
  }
  void main() {
    vec3 n = normalize(vN);
    vec3 v = normalize(cameraPosition - vP);
    float face = floor(vUv.z + 0.5);
    vec3 c = vTeinte;
    vec2 fil = vLocal.xy * 4.4;
    float long_ = 0.5 - vLocal.y / (2.0 * vDemi.y);
    float ao = 1.0;
    float art = floor(vMotif.x + 0.5);
    if (face == 4.0) {
      float l = texture2D(uMatieres, vec2(vLocal.z * 1.9, (vLocal.x + vLocal.y) * 0.3)).b;
      // Les pages s'enfoncent entre les cartons : le bord est plus sombre
      ao = 0.55 + 0.45 * smoothstep(0.0, 0.05, vDemi.z - 0.03 - abs(vLocal.z));
      sortir(eclairer(Surface(vec3(0.93, 0.905, 0.86) * (0.66 + 0.42 * l), 0.0, 0.2, 0.7, 0.05, ao), vP, n, v, ombrage(vP, 0.05)));
      return;
    }
    if (face == 2.0) {
      float arc = max(vDemi.z * 2.5 * 8.0 / (vDemi.y * 2.0), 1.0);
      c = mix(c, vEncre, titre(long_, (0.5 - vUv.x) * arc + 0.5));
      fil = vec2(vUv.x * vDemi.z * 2.6, vLocal.y) * 4.4;
      ao = 0.62 + 0.38 * smoothstep(0.0, 0.16, min(vUv.x, 1.0 - vUv.x));
    } else if (face == 0.0 && art > -0.5) {
      vec2 uv = clamp(vUv.xy, 0.004, 0.996);
      c = texture2D(uCouvertures, vec2((mod(art, 4.0) + uv.x) * 0.25, (1.0 - floor(art / 4.0) + uv.y) * 0.5)).rgb;
    } else if (face == 0.0) {
      c = mix(c, vEncre, titre(long_, (vLocal.x + vDemi.x * 0.42) / 0.40 + 0.5) * step(abs(vLocal.x + vDemi.x * 0.42), 0.2));
    }
    vec4 tissu = texture2D(uToile, fil);
    n = grener(n, vP, fil, (tissu.rg - 0.5) * 0.30);
    sortir(eclairer(Surface(c * (0.82 + 0.27 * tissu.b), 0.0, 0.8, 0.52, 0.16, ao), vP, n, v, ombrage(vP, 0.05)));
  }
`

const K = 11.4 / 100
/** Le L du logo, à l'échelle : un livre du monde mesure 1,56 de haut, le L plus de onze. */
export const L_GAUCHE = -4.33
export const L_FACE = -5
const RANG = 1.6
/** Place laissée au livre central, dans le pied rose. */
export const CASE = { x: L_GAUCHE + 31 * K + 2.42, y: RANG + 0.78, epaisseur: 0.31 }

type Livre = {
  p: THREE.Vector3
  q: THREE.Quaternion
  demi: [number, number, number]
  teinte: THREE.Color
  encre: THREE.Color
  art: number
  dos: number
  depart: number
  duree: number
  vol: THREE.Vector3
  axe: THREE.Vector3
  tours: number
  sortie: THREE.Vector3
}

function ranger(palier: Palier) {
  const alea = hasard(1870)
  const livres: Livre[] = []
  const couleurs = (l: string[]) => l.map((c) => new THREE.Color(c))
  const blancs = couleurs(["#FBFAF7", "#F4F2EC", "#EEF0F8", "#FFFFFF", "#F7F1EC"])
  const encres = couleurs([BLEU, BLEU, ENCRE, ROSE, NUIT])
  const roses = couleurs([ROSE, ROSE, "#EF7494", ROSE_PALE, "#F69BB2"])
  const encresPied = couleurs(["#FFFFFF", BLEU, ENCRE, "#FFFFFF"])
  const bleus = couleurs([BLEU, "#2440E8"])
  const blanc = new THREE.Color("#FFFFFF")
  const tirer = <T>(l: T[]) => l[Math.floor(alea() * l.length)]
  const base = new THREE.Matrix4()
  const jeu = new THREE.Quaternion()
  const haut = new THREE.Vector3(0, 1, 0)

  const ajouter = (x: number, y: number, z: number, axes: THREE.Vector3[], tourne: number, demi: Livre["demi"], teinte: THREE.Color, encre: THREE.Color, art = -1, dos = Math.floor(alea() * 16)) => {
    base.makeBasis(axes[0], axes[1], axes[2])
    const q = new THREE.Quaternion().setFromRotationMatrix(base)
    jeu.setFromAxisAngle(haut, tourne)
    q.premultiply(jeu)
    const h = y / 11.4
    const a = alea() * Math.PI * 2
    const cote = x < CASE.x - 0.2 ? -1 : 1
    // Du côté du texte, les livres tombent droit
    const ampleur = x > 0.5 ? 0.25 : 1
    livres.push({
      p: new THREE.Vector3(x, y, z),
      q,
      demi,
      teinte,
      encre,
      art,
      dos,
      depart: 0.408 + 0.078 * h + alea() * 0.022,
      duree: 0.044 + alea() * 0.012,
      vol: new THREE.Vector3((-2.2 + Math.cos(a) * 3.2) * ampleur, 9 + alea() * 9, (2 + Math.sin(a) * 4) * ampleur),
      axe: new THREE.Vector3(alea() - 0.5, alea() - 0.5, alea() - 0.5).normalize(),
      tours: 2 + alea() * 4,
      sortie: new THREE.Vector3(cote * (5 + alea() * 7), (y - 3) * (0.5 + alea() * 0.6), -2 - alea() * 9),
    })
  }

  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
  // Couché, dos vers nous / couché, tête vers nous / debout, dos vers nous
  const COUCHE = [v(0, 0, -1), v(-1, 0, 0), v(0, 1, 0)]
  const RETOURNE = [v(0, 0, 1), v(1, 0, 0), v(0, 1, 0)]
  const TETE = [v(-1, 0, 0), v(0, 0, 1), v(0, 1, 0)]
  const DEBOUT = [v(0, 0, -1), v(0, 1, 0), v(1, 0, 0)]
  const rangs = palier === "high" ? 2 : 1
  const partager = (total: number, moyenne: number) => {
    const n = Math.max(1, Math.round(total / moyenne))
    const e = Array.from({ length: n }, () => 0.62 + alea() * 0.76)
    const s = e.reduce((a, b) => a + b, 0)
    return e.map((x) => (x / s) * total)
  }

  // La tour blanche et ses deux bandes bleues
  const largeur = 28 * K
  for (const [bas, sommet, bleu] of [[0, 73.5, 0], [73.5, 76, 1], [76, 81, 0], [81, 86, 1], [86, 100, 0]]) {
    let y = bas * K
    for (const e of partager((sommet - bas) * K, bleu ? 0.285 : palier === "high" ? 0.265 : 0.33)) {
      const trois = !bleu && alea() < 0.2
      const nb = trois ? 3 : 2
      for (let i = 0; i < nb; i++) {
        const w = largeur / nb
        const x = L_GAUCHE + w * (i + 0.5)
        const demi: Livre["demi"] = trois ? [w / 2 - 0.012, 0.78, e / 2 - 0.003] : [0.5 + alea() * 0.02, w / 2 - 0.012, e / 2 - 0.003]
        for (let r = 0; r < (trois ? 1 : rangs); r++) {
          const prof = trois ? 0.78 : 0.53 + r * 1.05
          const axes = trois ? TETE : !bleu && alea() < 0.17 ? RETOURNE : COUCHE
          ajouter(x + (alea() - 0.5) * 0.03, y + e / 2, L_FACE - prof + (alea() - 0.5) * 0.09, axes, (alea() - 0.5) * 0.05, demi, tirer(bleu ? bleus : blancs), bleu ? blanc : tirer(encres))
        }
      }
      y += e
    }
  }

  // Le pied rose : deux rangées debout, une bande bleue, une place vide
  const pied = L_GAUCHE + 31 * K
  for (let rang = 0; rang < 2; rang++) {
    const trous = rang ? [[0, CASE.x - CASE.epaisseur / 2 - pied, 0], [CASE.x + CASE.epaisseur / 2 - pied, 29 * K, 0]] : [[0, 29 * K, 0]]
    for (const [g, d, bleu] of [...trous, [29 * K, 34 * K, 1], [34 * K, 45 * K, 0]]) {
      let x = pied + g
      for (const e of partager(d - g, bleu ? 0.285 : palier === "high" ? 0.25 : 0.32)) {
        const h = 0.765 + alea() * 0.03
        for (let r = 0; r < rangs; r++)
          ajouter(x + e / 2, rang * RANG + h, L_FACE - 0.53 - r * 1.05 + (alea() - 0.5) * 0.07, DEBOUT, 0, [0.51, h, e / 2 - 0.004], tirer(bleu ? bleus : roses), bleu ? blanc : tirer(encresPied))
        x += e
      }
    }
  }

  // Au pied du monument : les couvertures de la librairie, debout, tournées vers nous
  const vitrine: [number, number, number, number][] = [
    [-5.7, 1.2, 0.5, 0], [-3.95, 0.1, 0.22, 1], [-2.35, 1.5, 0.42, 5], [-0.75, 0.0, 0.1, 2],
    [0.85, 1.3, 0.3, 3], [2.45, -0.2, -0.05, 4], [4.0, 1.0, 0.14, 6], [-6.9, -1.6, 0.62, 7],
  ]
  for (const [x, z, r, art] of vitrine) {
    const e = 0.12 + alea() * 0.05
    ajouter(x, 0.78, z - 2.2, [v(1, 0, 0), v(0, 1, 0), v(0, 0, 1)], r, [0.52, 0.78, e], new THREE.Color(COUVERTURES[art].fond), new THREE.Color(COUVERTURES[art].encre), art, art)
    const l = livres[livres.length - 1]
    l.depart = 0.425 + alea() * 0.05
    l.vol.set(0, 8 + alea() * 6, 0)
    l.sortie.set(Math.sign(x - CASE.x) * 9, -1, 6)
  }
  return livres
}

export function creerVille(palier: Palier, communs: Communs, images: { uCouvertures: THREE.IUniform; uDos: THREE.IUniform }) {
  const livres = ranger(palier)
  const nb = livres.length
  const geometrie = livreFerme(palier === "high" ? 8 : 5)
  geometrie.instanceCount = nb
  const fixe = (nom: string, taille: number, valeur: (l: Livre) => number[]) =>
    geometrie.setAttribute(nom, new THREE.InstancedBufferAttribute(new Float32Array(livres.flatMap(valeur)), taille))
  fixe("iDemi", 3, (l) => l.demi)
  fixe("iTeinte", 3, (l) => l.teinte.toArray())
  fixe("iEncre", 3, (l) => l.encre.toArray())
  fixe("iMotif", 2, (l) => [l.art, l.dos])
  const pos = new THREE.InstancedBufferAttribute(new Float32Array(nb * 3), 3).setUsage(THREE.DynamicDrawUsage)
  const quat = new THREE.InstancedBufferAttribute(new Float32Array(nb * 4), 4).setUsage(THREE.DynamicDrawUsage)
  geometrie.setAttribute("iPos", pos)
  geometrie.setAttribute("iQuat", quat)
  const matieres = creerMatieres(palier, communs, images, SOMMET, FRAGMENT)
  const maillage = new THREE.Mesh(geometrie, matieres.rendu)
  const ombre = new THREE.Mesh(geometrie, matieres.ombre)
  maillage.frustumCulled = ombre.frustumCulled = false
  const Q = new THREE.Quaternion()
  const R = new THREE.Quaternion()

  return {
    maillage,
    ombre,
    maj(p: number, temps: number) {
      for (let i = 0; i < nb; i++) {
        const l = livres[i]
        const arrive = lisse(l.depart, l.depart + l.duree, p)
        const w = 1 - arrive * (2 - arrive)
        // Chute en spirale : le rayon se referme pendant que le livre descend
        const a = w * 2.2
        const vx = l.vol.x * Math.cos(a) - l.vol.z * Math.sin(a)
        const vz = l.vol.x * Math.sin(a) + l.vol.z * Math.cos(a)
        const s = lourd(0.6, 0.79, p)
        const flotte = 0.05 * Math.sin(temps * 0.9 + i) * (w + s)
        pos.setXYZ(i, l.p.x + vx * w + l.sortie.x * s, l.p.y + l.vol.y * w * w + l.sortie.y * s + flotte, l.p.z + vz * w + l.sortie.z * s)
        R.setFromAxisAngle(l.axe, l.tours * w + 1.4 * s)
        Q.copy(R).multiply(l.q)
        quat.setXYZW(i, Q.x, Q.y, Q.z, Q.w)
      }
      pos.needsUpdate = quat.needsUpdate = true
    },
    liberer() {
      geometrie.dispose()
      matieres.rendu.dispose()
      matieres.ombre.dispose()
    },
  }
}
