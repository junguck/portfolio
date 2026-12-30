import * as THREE from "three"
import { hasard } from "./outils"
import { BOUTIQUE, FOOT, PLACE, SCENE } from "./plan"

const POINTS = 96

/** Boucles suivies par les étudiants (x, z). */
const boucles: [number, number][][] = [
  [[0.95, 16.7], [1.35, 16.4], [1.35, -14], [0.95, -14.3], [0.82, -13.6], [0.82, 16.2]],
  [[-0.95, 16.7], [-0.82, 16.2], [-0.82, -13.6], [-0.95, -14.3], [-1.35, -14], [-1.35, 16.4]],
  [[-1.5, 17.45], [-9.1, 17.45], [-9.75, 16.6], [-9.75, 14.6], [-9.55, 14.5], [-9.5, 16.4], [-9, 17.2], [-1.5, 17.2], [-1.45, 6.5], [-8.9, 6.42], [-8.9, 6.6], [-1.2, 6.68]],
  [[-1.5, 4.55], [-9.1, 4.55], [-9.72, 3.9], [-9.72, -2.5], [-9.2, -3.1], [-1.5, -3.1]],
  [[-1.4, -3.3], [-9.3, -3.3], [-9.55, -5.4], [-9.2, -5.65], [-1.4, -5.65]],
  [[-1.5, -5.85], [-6, -5.8], [-9.1, -5.95], [-9.75, -6.9], [-9.72, -13.4], [-9.1, -14.4], [-1.5, -14.3]],
  [[1.5, 17], [9.2, 17.05], [9.6, 16.4], [9.62, 7], [9.55, 7], [9.5, 16.2], [9.1, 16.85], [2.5, 16.8], [2.45, 14.4], [1.5, 14.35]],
  [[1.5, 14.35], [7.3, 14.35], [7.45, 13.9], [7.45, 7.6], [7.2, 7.35], [2.7, 7.35], [2.55, 7.6], [2.55, 9.4], [1.5, 9.45]],
  [[1.5, 5], [7.2, 5], [7.45, 4.7], [7.45, -2.2], [7.1, -2.5], [2.6, -2.45], [2.5, 0.2], [1.5, 0.25]],
  [[6.2, 0.4], [6.9, 0.35], [6.95, 3.35], [6.6, 3.5], [2.85, 3.45], [2.8, 0.4]],
  [[1.5, -5.05], [7.5, -5.05], [7.65, -5.4], [7.65, -11.1], [7.4, -11.45], [2.45, -11.4], [2.3, -11], [1.5, -10.95]],
  [[5.1, -6.5], [6.4, -7], [6.8, -8.1], [6.3, -9.4], [5.1, -9.85], [3.8, -9.4], [3.4, -8.1], [3.8, -6.9]],
  [[1.4, -11.7], [7.3, -11.8], [7.4, -12.05], [1.4, -12]],
  [[-5.7, -15.35], [5.7, -15.35], [5.75, -15.05], [-5.75, -15.05]],
  [[-5.75, -14.95], [0, -14], [5.75, -14.95], [5.8, -15.1], [0, -14.35], [-5.8, -15.1]],
]

function chemins() {
  const d = new Float32Array(POINTS * boucles.length * 2)
  const longueurs: number[] = []
  boucles.forEach((b, k) => {
    const courbe = new THREE.CatmullRomCurve3(b.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, "catmullrom", 0.12)
    courbe.arcLengthDivisions = 240
    longueurs.push(courbe.getLength())
    const p = new THREE.Vector3()
    for (let i = 0; i < POINTS; i++) {
      courbe.getPointAt(i / POINTS, p)
      d[(k * POINTS + i) * 2] = p.x
      d[(k * POINTS + i) * 2 + 1] = p.z
    }
  })
  const texture = new THREE.DataTexture(d, POINTS, boucles.length, THREE.RGFormat, THREE.FloatType)
  texture.needsUpdate = true
  return { texture, longueurs }
}

/** Les étapes des services : d'une main à l'autre, puis d'un bout à l'autre du campus. */
export const relais: [number, number][] = [
  [2.72, -5.7], [6.75, -6.25], [3.15, -8.3], [6.95, -9.6], [4.2, -10.6], [6.1, -7.7], [3.7, -6.35], [1.15, -8.9],
  [-1.2, -6.2], [1.2, -3.4], [3.05, 0.1], [7.3, 1.6], [2.7, 4.95], [-1.25, 6.4], [2.6, 9.4], [7.3, 11.6], [1.3, 13.6], [-2.4, 17.1],
]

export function creerFoule(fin: boolean) {
  const { texture, longueurs } = chemins()
  const marche: number[] = []
  const allure: number[] = []
  const h = hasard(5)
  const ajouter = (m: [number, number, number, number], a: [number, number, number, number]) => {
    marche.push(...m)
    allure.push(...a)
  }

  const total = longueurs.reduce((s, v) => s + v, 0)
  const promeneurs = fin ? 330 : 150
  const rangees = fin ? 96 : 64
  for (let i = 0; i < promeneurs; i++) {
    let t = ((i + h() * 0.6) / promeneurs) * total
    let k = 0
    while (k < longueurs.length - 1 && t > longueurs[k]) t -= longueurs[k++]
    // le rang est tiré au hasard : les deux rangées se remplissent de partout
    const sens = h() < 0.5 ? 1 : -1
    ajouter([k, t / longueurs[k], (sens * (0.13 + h() * 0.12)) / longueurs[k], (h() - 0.5) * 0.2], [0, h(), 0.85 + h() * 0.35, -1])
  }
  const ordre = Array.from({ length: promeneurs }, (_, i) => i)
  for (let i = ordre.length - 1; i > 0; i--) {
    const j = Math.floor(h() * (i + 1))
    ;[ordre[i], ordre[j]] = [ordre[j], ordre[i]]
  }
  for (let r = 0; r < rangees; r++) allure[ordre[r] * 4 + 3] = r

  // les joueurs
  const poste: [number, number][] = [[0, -4.3], [-1.9, -2.9], [-0.7, -3.1], [0.7, -3.1], [1.9, -2.9], [-1.5, -1.6], [0, -1.8], [1.5, -1.6], [-1.6, -0.4], [0.1, -0.5], [1.7, -0.3]]
  for (const [x, z] of poste) {
    ajouter([FOOT.x + x, FOOT.z + z, 0.32, 1], [1, h(), 1.05, 0])
    ajouter([FOOT.x - x * 0.9, FOOT.z - z + 0.25, 0.32, 0], [1, h(), 1.05, 0])
  }
  // la tribune
  for (let i = 0; i < (fin ? 46 : 20); i++) {
    const rang = Math.floor(h() * 4)
    ajouter([FOOT.x - FOOT.l - 0.56 - rang * 0.13, FOOT.z + (h() - 0.5) * 4.8, 0.004, 0.1 + rang * 0.1], [4, h(), 0.8, 0])
  }
  // le public de l'amphithéâtre
  const places = fin ? 190 : 84
  for (let i = 0; i < places; i++) {
    const rang = Math.floor(Math.sqrt(h()) * 7)
    const r = 1.62 + rang * 0.29
    const a = (h() - 0.5) * 3.1
    ajouter([SCENE.x + r * Math.sin(a), SCENE.z + r * Math.cos(a), 0.006, 0.1 + rang * 0.105], [2, h(), 0.72 + h() * 0.12, 0])
  }
  for (let i = 0; i < (fin ? 34 : 14); i++) {
    const a = (h() - 0.5) * 3
    const r = 0.5 + h() * 0.95
    ajouter([SCENE.x + r * Math.sin(a), SCENE.z + 0.1 + r * Math.cos(a), 0.012, 0.075], [2, h(), 0.78, 0])
  }
  // les clients de la boutique
  for (const [x, z] of [[-0.62, 0.92], [-0.28, 1.2], [0.42, 1.02], [0.78, 1.36], [-1.05, 1.5], [0.1, 1.62]]) ajouter([BOUTIQUE.x + x, BOUTIQUE.z + z, 0.03, 0.06], [3, h(), 0.95, 0])
  ajouter([BOUTIQUE.x + 0.1, BOUTIQUE.z - 0.32, 0.02, 0.06], [3, h(), 1, 0])
  // les relais des services
  for (const [x, z] of relais) ajouter([x, z, 0, 0.03], [4, h(), 1.05, 0])
  // autour des tables de la place
  for (const [dx, dz] of [[-1.5, -0.7], [1.45, 0.9], [-0.9, 1.6], [1.2, -1.5]])
    for (let k = 0; k < 3; k++) {
      const a = k * 1.57 + dx
      ajouter([PLACE.x + dx + 0.24 * Math.cos(a), PLACE.z + dz + 0.24 * Math.sin(a), 0, 0.07], [4, h(), 0.72, 0])
    }

  return { chemins: texture, marche, allure, n: marche.length / 4, rangees }
}
