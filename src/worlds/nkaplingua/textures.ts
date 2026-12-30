import * as THREE from "three"
import { enveloppe, langues, LONGUEUR_VOIX } from "./langues.ts"
import { PERIODE, RANGS } from "./mesures.ts"
import { dessinerMotif } from "./motif.ts"

/** Une ligne par langue. R : force de la voix ; G : attaque des consonnes. */
export function textureVoix() {
  const pixels = new Uint8Array(LONGUEUR_VOIX * langues.length * 4)
  langues.forEach((_, rang) => {
    const { force, attaque } = enveloppe(rang)
    for (let i = 0; i < LONGUEUR_VOIX; i++) {
      const o = (rang * LONGUEUR_VOIX + i) * 4
      pixels[o] = Math.round(force[i] * 255)
      pixels[o + 1] = Math.round(attaque[i] * 255)
      pixels[o + 3] = 255
    }
  })
  const t = new THREE.DataTexture(pixels, LONGUEUR_VOIX, langues.length)
  t.wrapS = THREE.RepeatWrapping
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}

export function textureMotif() {
  const t = new THREE.DataTexture(dessinerMotif(), PERIODE, RANGS)
  t.wrapS = THREE.RepeatWrapping
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 8
  t.needsUpdate = true
  return t
}

const PHASES = 256
const SERRAGES = 48
export const SERRAGE_MAX = 2.35

/**
 * Coupe d'un rideau plissé : une courbe en méandre qui garde sa longueur, donc de vrais plis.
 * En abscisse, un pli ; en ordonnée, le serrage. R : écart en x ; G : profondeur ; B : longueur restante.
 */
export function texturePli() {
  const donnees = new Uint16Array(PHASES * SERRAGES * 4)
  const xs = new Float64Array(PHASES + 1)
  const zs = new Float64Array(PHASES + 1)
  for (let j = 0; j < SERRAGES; j++) {
    const omega = (j / (SERRAGES - 1)) * SERRAGE_MAX
    for (let i = 0; i < PHASES; i++) {
      const angle = omega * Math.sin((2 * Math.PI * (i + 0.5)) / PHASES)
      xs[i + 1] = xs[i] + Math.cos(angle) / PHASES
      zs[i + 1] = zs[i] + Math.sin(angle) / PHASES
    }
    const reste = xs[PHASES]
    const milieu = zs[PHASES / 2] / 2
    for (let i = 0; i < PHASES; i++) {
      const o = (j * PHASES + i) * 4
      donnees[o] = THREE.DataUtils.toHalfFloat((xs[i] + xs[i + 1]) / 2 - reste * ((i + 0.5) / PHASES))
      donnees[o + 1] = THREE.DataUtils.toHalfFloat((zs[i] + zs[i + 1]) / 2 - milieu)
      donnees[o + 2] = THREE.DataUtils.toHalfFloat(reste)
      donnees[o + 3] = THREE.DataUtils.toHalfFloat(1)
    }
  }
  const t = new THREE.DataTexture(donnees, PHASES, SERRAGES, THREE.RGBAFormat, THREE.HalfFloatType)
  t.wrapS = THREE.RepeatWrapping
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}
