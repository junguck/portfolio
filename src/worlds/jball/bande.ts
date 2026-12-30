import { CADENCE, NB, avancer, commencer, imageSuivante, type Casse, type Table } from "./physique"

/**
 * La bande : positions et rotations de chaque bille, image par image.
 * Après la chute de la 8, les autres rejoignent la haie d'honneur : les pleines à gauche, les rayées à droite.
 */
export type Bande = {
  n: number
  pos: Float32Array
  rot: Float32Array
  /** Instants, en secondes de jeu. */
  impact: number
  bande8: number
  chute: number
  haie: number
  fin: number
}

/** Rangs de la haie, du plus proche au plus lointain. */
const RANGS = [-14, -21, -28.5, -36.5, -44.5, -52.5, -60]
const DUREE_HAIE = 1.9
const DUREE_ECART = 1.5

type Cible = { x: number; z: number }

/** Attribue les places d'un camp pour que la somme des trajets soit la plus courte. */
function placer(t: Table, camp: number[], cote: number, allee: number): Map<number, Cible> {
  const places = RANGS.map((z) => ({ x: cote * allee, z }))
  let mieux = Infinity
  let choix = camp
  const essayer = (reste: number[], pris: number[], somme: number) => {
    if (somme >= mieux) return
    if (!reste.length) {
      mieux = somme
      choix = pris
      return
    }
    const p = places[pris.length]
    for (const i of reste) {
      const dx = t.x[i] - p.x
      const dz = t.z[i] - p.z
      essayer(
        reste.filter((k) => k !== i),
        [...pris, i],
        somme + dx * dx + dz * dz,
      )
    }
  }
  essayer(camp, [], 0)
  return new Map(choix.map((i, k) => [i, places[k]]))
}

/** Le calcul rend la main régulièrement pour ne jamais bloquer une image. `allee` : demi-largeur de l'allée. */
export function* enregistrer(casse: Casse, allee: number): Generator<void, Bande> {
  const partie = commencer(casse)
  const { t } = partie
  const max = Math.ceil(CADENCE * 6.5)
  const pos = new Float32Array(max * NB * 3)
  const rot = new Float32Array(max * NB * 4)
  let n = 0
  const noter = () => {
    for (let i = 0; i < NB; i++) {
      const p = (n * NB + i) * 3
      pos[p] = t.x[i]
      pos[p + 1] = t.y[i]
      pos[p + 2] = t.z[i]
      const r = (n * NB + i) * 4
      for (let k = 0; k < 4; k++) rot[r + k] = t.q[i * 4 + k]
    }
    n++
  }
  const pause = () => n % 220 === 0

  let bande8 = 0
  let chute = 0
  noter()
  while (n < CADENCE * 3) {
    imageSuivante(partie)
    noter()
    if (!bande8 && t.bandes[8]) bande8 = n / CADENCE
    if (!chute && t.poche[8] >= 0) chute = n / CADENCE
    if (chute) break
    if (pause()) yield
  }

  const haie = n / CADENCE
  const places = new Map([
    ...placer(t, [1, 2, 3, 4, 5, 6, 7], -1, allee),
    ...placer(t, [9, 10, 11, 12, 13, 14, 15], 1, allee),
    [0, { x: 15, z: -58 }] as const,
  ])
  const images = Math.round((DUREE_HAIE + DUREE_ECART) * CADENCE)
  for (let k = 0; k < images; k++) {
    const s = k / CADENCE
    // La place s'éloigne du centre une fois la haie formée.
    const ouvre = Math.max(0, s - DUREE_HAIE) / DUREE_ECART
    for (let sous = 0; sous < 2; sous++) {
      const dt = 1 / (CADENCE * 2)
      for (const [i, c] of places) {
        if (t.poche[i] >= 0) continue
        const cx = c.x * (1 + 1.1 * ouvre * ouvre)
        const prise = Math.min(1, s / 0.35)
        let ax = (cx - t.x[i]) * 26 - t.vx[i] * 9.2
        let az = (c.z - t.z[i]) * 26 - t.vz[i] * 9.2
        const a = Math.sqrt(ax * ax + az * az)
        const lim = 260 * prise
        if (a > lim) {
          ax *= lim / a
          az *= lim / a
        }
        t.vx[i] += ax * dt
        t.vz[i] += az * dt
        t.rx[i] = t.vx[i]
        t.rz[i] = t.vz[i]
      }
      avancer(t, dt, 0.35)
    }
    noter()
    if (pause()) yield
  }
  return {
    n,
    pos: pos.slice(0, n * NB * 3),
    rot: rot.slice(0, n * NB * 4),
    impact: partie.impact / CADENCE,
    bande8,
    chute,
    haie,
    fin: (n - 1) / CADENCE,
  }
}

/** Lit la bille `i` à l'instant `s` : position et vitesse (rayons par seconde), puis rotation. */
export function lire(b: Bande, s: number, i: number, pos: Float32Array, vit: Float32Array, rot: Float32Array) {
  const f = Math.min(Math.max(s * CADENCE, 0), b.n - 1.001)
  const k = Math.floor(f)
  const u = f - k
  const a = (k * NB + i) * 3
  const c = a + NB * 3
  for (let j = 0; j < 3; j++) {
    const v0 = b.pos[a + j]
    const v1 = b.pos[c + j]
    pos[i * 3 + j] = v0 + (v1 - v0) * u
    vit[i * 3 + j] = (v1 - v0) * CADENCE
  }
  const q = (k * NB + i) * 4
  const r = q + NB * 4
  let n = 0
  for (let j = 0; j < 4; j++) {
    const v = b.rot[q + j] * (1 - u) + b.rot[r + j] * u
    rot[i * 4 + j] = v
    n += v * v
  }
  n = 1 / Math.sqrt(n)
  for (let j = 0; j < 4; j++) rot[i * 4 + j] *= n
}
