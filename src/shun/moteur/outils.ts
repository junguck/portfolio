/** Petites fonctions de calcul partagées par les scènes. */
export const borner = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const melanger = (a: number, b: number, t: number) => a + (b - a) * t
export const lisser = (a: number, b: number, x: number) => {
  const t = borner((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const amortir = (a: number, b: number, vitesse: number, dt: number) => melanger(a, b, 1 - Math.exp(-vitesse * dt))

export type Ressort = { x: number; v: number }

/** Ressort amorti : donne du poids aux portes. */
export function tendre(r: Ressort, cible: number, raideur: number, frein: number, dt: number) {
  const pas = Math.max(1, Math.ceil(dt / 0.008))
  const h = dt / pas
  for (let i = 0; i < pas; i++) {
    r.v += ((cible - r.x) * raideur - r.v * frein) * h
    r.x += r.v * h
  }
}

/**
 * Prise de vue : position, point visé, focale, décentrement (dx, dy, en demi-écrans) et roulis.
 * Le décentrement place le sujet hors du centre sans déformer sa perspective, comme un objectif à bascule.
 */
export type Plan = {
  p: number
  pos: [number, number, number]
  vers: [number, number, number]
  fov: number
  dx?: number
  dy?: number
  roulis?: number
}

const CANAUX = 10
const lireCanal = (k: Plan, c: number) =>
  c < 3 ? k.pos[c] : c < 6 ? k.vers[c - 3] : c === 6 ? k.fov : c === 7 ? (k.dx ?? 0) : c === 8 ? (k.dy ?? 0) : (k.roulis ?? 0)

/** Pentes d'une interpolation cubique monotone (Fritsch-Carlson) : pas de dépassement entre deux points. */
function pentesMonotones(x: number[], y: number[]) {
  const n = x.length
  const m = new Float64Array(n)
  for (let i = 1; i < n - 1; i++) {
    const h0 = x[i] - x[i - 1]
    const h1 = x[i + 1] - x[i]
    const d0 = (y[i] - y[i - 1]) / h0
    const d1 = (y[i + 1] - y[i]) / h1
    if (d0 * d1 > 0) m[i] = (3 * (h0 + h1)) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1)
  }
  return m
}

const hermite = (t: number, h: number, a: number, b: number, ma: number, mb: number) => {
  const t2 = t * t
  const t3 = t2 * t
  return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * h * ma + (3 * t2 - 2 * t3) * b + (t3 - t2) * h * mb
}

/** Courbe lisse passant par des points (x croissants). */
export function creerCourbe(x: number[], y: number[]) {
  const m = pentesMonotones(x, y)
  return (v: number) => {
    let i = 0
    while (i < x.length - 2 && v > x[i + 1]) i++
    const h = x[i + 1] - x[i]
    return hermite(borner((v - x[i]) / h), h, y[i], y[i + 1], m[i], m[i + 1])
  }
}

/** Trajet de caméra : suite de plans reliés sans à-coup. */
export function creerTrajet(plans: Plan[]) {
  const n = plans.length
  const x = plans.map((k) => k.p)
  const pentes = Array.from({ length: CANAUX }, (_, c) =>
    pentesMonotones(
      x,
      plans.map((k) => lireCanal(k, c)),
    ),
  )
  const sortie = new Float64Array(CANAUX)
  return (p: number) => {
    let i = 0
    while (i < n - 2 && p > plans[i + 1].p) i++
    const a = plans[i]
    const b = plans[Math.min(i + 1, n - 1)]
    const h = b.p - a.p || 1
    const t = borner((p - a.p) / h)
    for (let c = 0; c < CANAUX; c++)
      sortie[c] = hermite(t, h, lireCanal(a, c), lireCanal(b, c), pentes[c][i], pentes[c][Math.min(i + 1, n - 1)])
    return sortie
  }
}
