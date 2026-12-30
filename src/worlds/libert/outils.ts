import * as THREE from "three"

export const borne = (x: number, bas = 0, haut = 1) => (x < bas ? bas : x > haut ? haut : x)
export const entre = (a: number, b: number, t: number) => a + (b - a) * t

/** 0 avant `a`, 1 après `b`, départ et arrivée en douceur. */
export const lisse = (a: number, b: number, x: number) => {
  const t = borne((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** Comme `lisse`, avec plus de poids : l'accélération aussi part de zéro. */
export const lourd = (a: number, b: number, x: number) => {
  const t = borne((x - a) / (b - a))
  return t * t * t * (t * (t * 6 - 15) + 10)
}

/** Générateur pseudo-aléatoire : la même graine redonne toujours le même monde. */
export function hasard(graine: number) {
  let a = graine >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type Cles = readonly (readonly number[])[]

/**
 * Piste d'animation : `cles` = [[position, valeur, valeur…], …].
 * Interpolation cubique monotone (Fritsch-Carlson) : passe par chaque clé sans jamais dépasser.
 */
export function piste(cles: Cles) {
  const n = cles.length
  const m = cles[0].length - 1
  const pentes = new Float64Array(n * m)
  for (let c = 0; c < m; c++) {
    const d: number[] = []
    for (let i = 0; i < n - 1; i++) d.push((cles[i + 1][c + 1] - cles[i][c + 1]) / (cles[i + 1][0] - cles[i][0]))
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) continue
      const h0 = cles[i][0] - cles[i - 1][0]
      const h1 = cles[i + 1][0] - cles[i][0]
      const w1 = 2 * h1 + h0
      const w2 = h1 + 2 * h0
      pentes[i * m + c] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    }
  }
  return (x: number, sortie: Float64Array | number[]) => {
    let i = 0
    while (i < n - 2 && x > cles[i + 1][0]) i++
    const a = cles[i]
    const b = cles[i + 1]
    const h = b[0] - a[0]
    const t = borne((x - a[0]) / h)
    const t2 = t * t
    const t3 = t2 * t
    for (let c = 0; c < m; c++) {
      sortie[c] =
        (2 * t3 - 3 * t2 + 1) * a[c + 1] +
        (t3 - 2 * t2 + t) * h * pentes[i * m + c] +
        (3 * t2 - 2 * t3) * b[c + 1] +
        (t3 - t2) * h * pentes[(i + 1) * m + c]
    }
  }
}

/** Couleur de marque corrigée : le tone mapping « Neutral » retire un léger décalage, on l'ajoute d'avance. */
export function fidele(hex: string) {
  const c = new THREE.Color(hex)
  const m = Math.min(c.r, c.g, c.b)
  const ajout = m < 0.04 ? 0.4 * Math.sqrt(m) - m : 0.04
  return new THREE.Color(c.r + ajout, c.g + ajout, c.b + ajout)
}
