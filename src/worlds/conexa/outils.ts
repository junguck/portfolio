import * as THREE from "three"

export type RVB = readonly [number, number, number]

/** Couleur de marque vers le linéaire. */
export const rvb = (hex: string): RVB => {
  const c = new THREE.Color(hex)
  return [c.r, c.g, c.b]
}

/** Hasard reproductible : le campus est toujours le même. */
export function hasard(graine: number) {
  let a = graine >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const borner = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const melange = (a: number, b: number, t: number) => a + (b - a) * t

/** Rampe douce de 0 à 1 entre a et b. */
export const rampe = (v: number, a: number, b: number) => {
  const t = borner((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

export type Pose = {
  r?: number
  angle?: number
  cote?: number
  teinte?: RVB
  /** Quatrième composante de la teinte : lumière reçue des fenêtres, style de façade… */
  s?: number
  p?: number
  q?: number
}

/** Une série d'éléments instanciés : centre, demi-dimensions, orientation, teinte. */
export class Lot {
  readonly centre: number[] = []
  readonly demi: number[] = []
  readonly tour: number[] = []
  readonly teinte: number[] = []
  readonly plus: number[] = []

  get n() {
    return this.centre.length / 4
  }

  poser(x: number, y: number, z: number, hx: number, hy: number, hz: number, o: Pose = {}) {
    const a = o.angle ?? 0
    const [r, v, b] = o.teinte ?? [0.8, 0.77, 0.73]
    this.centre.push(x, y, z, o.cote ?? Math.sign(x))
    this.demi.push(hx, hy, hz, o.r ?? 0.016)
    this.tour.push(Math.cos(a), Math.sin(a), o.p ?? 0, o.q ?? 0)
    this.teinte.push(r, v, b, o.s ?? 0)
  }
}

/** Repère d'un bâtiment tourné autour de la verticale. */
export function repere(x: number, z: number, angle: number) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return (lx: number, lz: number): [number, number] => [x + c * lx + s * lz, z - s * lx + c * lz]
}
