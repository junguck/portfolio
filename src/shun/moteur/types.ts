import type * as THREE from "three"

export type Palier = "high" | "low"

/** Taille de la vue en pixels CSS (l, h) et en pixels rendus (pl, ph). */
export type Cadre = { l: number; h: number; pl: number; ph: number; ratio: number; portrait: boolean }

/** Pointeur lissé, de −1 à 1 (y vers le haut). `vif` retombe à 0 quand rien ne bouge. */
export type Souris = { x: number; y: number; vif: number; touche: boolean }

export type Instant = { temps: number; dt: number; cadre: Cadre; souris: Souris }

/** Une affiche vivante : une scène, sa caméra, et une mise à jour pilotée par le défilement (p de 0 à 1). */
export type Tableau = {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  /** Force du halo lumineux autour des sources. */
  halo: number
  maj: (p: number, instant: Instant) => void
  /** Image de la scène suivante, vue par la porte (0 : absente, 1 : seule visible). */
  portail?: { texture: THREE.Texture | null; melange: number }
  liberer: () => void
}
