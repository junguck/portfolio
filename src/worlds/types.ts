import type { Vector2 } from "three"

export type Ref<T> = { current: T }

/**
 * Contrat d'un monde 3D.
 *
 * `progress` avance avec le défilement :
 *   −0,34 → 0    : on aperçoit le monde par la porte du monde précédent
 *    0    → 0,66 : le monde raconte le projet
 *    0,66 → 1    : une porte noire apparaît au centre et grandit ; le monde s'écarte et la laisse passer
 */
export type WorldProps = {
  progress: Ref<number>
  /** Pointeur lissé, −1 → 1 sur chaque axe (y vers le haut) */
  pointer: Ref<Vector2>
  /** Vitesse de défilement lissée, environ −1 → 1 */
  velocity: Ref<number>
  tier: "high" | "low"
}

/** Fin de l'arrivée, début du départ. */
export const ARRIVEE = -0.34
export const DEPART = 0.66
