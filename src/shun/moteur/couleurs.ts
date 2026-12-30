import * as THREE from "three"
import { creerCourbe } from "./outils"

/** Couleurs relevées sur les affiches du studio. */
export const NOIR = "#111111"
export const ORANGE = "#FF5114"

/** Le dégradé de la porte, du sol (0) au sommet de l'arche (1). */
const ARRETS: [number, string][] = [
  [0, "#FFE6CB"],
  [0.09, "#FFCF9F"],
  [0.18, "#FFB879"],
  [0.27, "#FFA163"],
  [0.36, "#FF8748"],
  [0.45, "#FF6D27"],
  [0.54, "#FF6120"],
  [0.64, "#FE5417"],
  [0.74, "#FD440C"],
  [0.86, "#EE3D06"],
  [1, "#DE3404"],
]

/** Transforme une liste d'arrêts en texture 1 × 128 (valeurs linéaires), par une courbe lisse. */
export function creerDegrade(arrets: [number, string][] = ARRETS) {
  const n = 128
  const donnees = new Uint16Array(n * 4)
  const courbes = [0, 1, 2].map((c) =>
    creerCourbe(
      arrets.map((a) => a[0]),
      arrets.map((a) => parseInt(a[1].slice(1 + c * 2, 3 + c * 2), 16) / 255),
    ),
  )
  const couleur = new THREE.Color()
  for (let i = 0; i < n; i++) {
    // Mélange dans l'espace affiché, comme sur les affiches, puis passage en linéaire.
    const [r, v, b] = courbes.map((f) => f(i / (n - 1)))
    couleur.setRGB(r, v, b, THREE.LinearSRGBColorSpace).convertSRGBToLinear()
    donnees.set([couleur.r, couleur.g, couleur.b, 1].map(THREE.DataUtils.toHalfFloat), i * 4)
  }
  const t = new THREE.DataTexture(donnees, 1, n, THREE.RGBAFormat, THREE.HalfFloatType)
  t.minFilter = THREE.LinearFilter
  t.magFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}

/** Même dégradé, lu côté JavaScript (linéaire). */
export function lireDegrade(texture: THREE.DataTexture, t: number, sortie = new THREE.Color()) {
  const d = texture.image.data as Uint16Array
  const i = Math.round(Math.min(1, Math.max(0, t)) * (d.length / 4 - 1)) * 4
  return sortie.setRGB(
    THREE.DataUtils.fromHalfFloat(d[i]),
    THREE.DataUtils.fromHalfFloat(d[i + 1]),
    THREE.DataUtils.fromHalfFloat(d[i + 2]),
    THREE.LinearSRGBColorSpace,
  )
}

export const lineaire = (hex: string) => {
  const c = new THREE.Color(hex)
  return new THREE.Vector3(c.r, c.g, c.b)
}
