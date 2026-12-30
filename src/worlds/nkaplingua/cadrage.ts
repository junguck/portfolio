import * as THREE from "three"

/** p, visée x y z, lacet et tangage (degrés), distance, roulis (degrés) */
type Cle = [number, number, number, number, number, number, number, number]

const paysage: Cle[] = [
  [-0.34, -4.0, 0.333, 0, -30, 7, 1.55, -5],
  [-0.16, -4.1, 0.333, 0, -26, 6, 2.5, -3],
  [0.02, -3.15, 0.3, 0, -18, 4, 6.2, 0],
  [0.1, -2.6, 0.05, 0, -15, 3, 9.0, 0],
  [0.2, -0.75, 0.05, 0, -10, 2, 15.4, 0],
  [0.33, -1.7, -0.1, 0, -36, 7, 9.6, 0],
  [0.44, -1.4, 0, 0, -31, 5, 11, 0],
  [0.54, 0, 0, 0, -12, 3, 15.6, 0],
  [0.64, 0, 0, 0, 0, 0, 15.6, 0],
  [1, 0, 0, 0, 0, 0, 15, 0],
]

const portrait: Cle[] = [
  [-0.34, -4.0, 0.333, 0, -24, 7, 2.1, -5],
  [-0.16, -4.1, 0.333, 0, -20, 6, 3.2, -3],
  [0.0, -4.75, -0.35, 0, -14, 4, 7.6, 0],
  [0.09, -4.55, -1.6, 0, -11, 3, 14, 0],
  [0.2, -3.9, -3.3, 0, -8, 2, 25, 0],
  [0.33, -2.6, -2.2, 0, -32, 7, 14, 0],
  [0.44, -2.6, -2.4, 0, -26, 5, 16, 0],
  [0.55, -4, -3.6, 0, -6, 2, 25, 0],
  [0.615, 0, 0, 0, 0, 0, 15.6, 0],
  [1, 0, 0, 0, 0, 0, 15, 0],
]

/** Tangentes d'une interpolation cubique monotone : la caméra ne dépasse jamais ses repères. */
function tangentes(cles: Cle[]) {
  return cles.map((_, i) =>
    cles[i].map((_, k) => {
      if (k === 0 || i === 0 || i === cles.length - 1) return 0
      const a = (cles[i][k] - cles[i - 1][k]) / (cles[i][0] - cles[i - 1][0])
      const b = (cles[i + 1][k] - cles[i][k]) / (cles[i + 1][0] - cles[i][0])
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
    }),
  )
}

const pistes = {
  paysage: { cles: paysage, pentes: tangentes(paysage) },
  portrait: { cles: portrait, pentes: tangentes(portrait) },
}

const RAD = Math.PI / 180
const valeur = new Float32Array(8)
const visee = new THREE.Vector3()

export function cadrer(
  camera: THREE.PerspectiveCamera,
  p: number,
  estPortrait: boolean,
  pointeur: THREE.Vector2,
  temps: number,
) {
  const { cles, pentes } = pistes[estPortrait ? "portrait" : "paysage"]
  let i = 0
  while (i < cles.length - 2 && p > cles[i + 1][0]) i++
  const a = cles[i]
  const b = cles[i + 1]
  const h = b[0] - a[0]
  const t = Math.min(1, Math.max(0, (p - a[0]) / h))
  const t2 = t * t
  const t3 = t2 * t
  for (let k = 1; k < 8; k++) {
    valeur[k] =
      (2 * t3 - 3 * t2 + 1) * a[k] +
      (t3 - 2 * t2 + t) * h * pentes[i][k] +
      (-2 * t3 + 3 * t2) * b[k] +
      (t3 - t2) * h * pentes[i + 1][k]
  }
  const lacet = (valeur[4] + pointeur.x * 2.6 + 0.5 * Math.sin(temps * 0.23)) * RAD
  const tangage = (valeur[5] - pointeur.y * 1.8 + 0.4 * Math.sin(temps * 0.31 + 1)) * RAD
  const d = valeur[6]
  visee.set(valeur[1], valeur[2], valeur[3])
  camera.position.set(
    visee.x + Math.sin(lacet) * Math.cos(tangage) * d,
    visee.y + Math.sin(tangage) * d,
    visee.z + Math.cos(lacet) * Math.cos(tangage) * d,
  )
  camera.up.set(Math.sin(valeur[7] * RAD), Math.cos(valeur[7] * RAD), 0)
  camera.lookAt(visee)
}

const rayon = new THREE.Vector3()

/** Point du plan des fils (z = 0) vu à travers un point de l'écran. */
export function versPlan(camera: THREE.PerspectiveCamera, x: number, y: number, sortie: THREE.Vector3) {
  rayon.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize()
  const k = rayon.z < -0.02 ? -camera.position.z / rayon.z : 60
  return sortie.copy(camera.position).addScaledVector(rayon, Math.min(k, 60))
}
