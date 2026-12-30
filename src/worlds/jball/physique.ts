/**
 * La partie : une casse de billard simulée une seule fois, à pas fixe, puis lue comme une bande.
 *
 * Unité : 1 = le rayon d'une bille (28,575 mm). Un mètre vaut donc 35 unités.
 * Repère : x vers la droite, y vers le haut, z vers le spectateur. La mouche de pied est en (0, 0).
 *
 * Le calcul n'emploie que + − × ÷ et la racine carrée, exacts au bit près partout :
 * la même casse se joue sur tous les navigateurs, malgré le chaos du billard.
 */
export const NB = 16
export const METRE = 35
const G = 9.81 * METRE

/** Nez des bandes d'une table de 9 pieds : 2,54 m × 1,27 m. */
export const TABLE = { x: 22.2, pied: 22.2, tete: -66.7, milieu: -22.2 }

export type Poche = { x: number; z: number; r: number }
const DEBORD_COIN = 0.85
const RETRAIT_MILIEU = 1.55
/** Les six trous. L'indice 0 est la poche d'or, au milieu à droite. */
export const POCHES: readonly Poche[] = [
  { x: TABLE.x + RETRAIT_MILIEU, z: TABLE.milieu, r: 2.25 },
  { x: -TABLE.x - RETRAIT_MILIEU, z: TABLE.milieu, r: 2.25 },
  { x: TABLE.x + DEBORD_COIN, z: TABLE.pied + DEBORD_COIN, r: 2.3 },
  { x: -TABLE.x - DEBORD_COIN, z: TABLE.pied + DEBORD_COIN, r: 2.3 },
  { x: TABLE.x + DEBORD_COIN, z: TABLE.tete - DEBORD_COIN, r: 2.3 },
  { x: -TABLE.x - DEBORD_COIN, z: TABLE.tete - DEBORD_COIN, r: 2.3 },
]
/** Demi-ouverture entre les becs des bandes. */
export const BEC_MILIEU = 2.35
export const BEC_COIN = 2.95

export type Casse = {
  graine: number
  /** Départ latéral de la blanche, sur la ligne de tête. */
  x0: number
  /** Point visé, décalé par rapport au centre de la bille de tête. */
  visee: number
  /** Vitesse de la blanche, en rayons par seconde. */
  vitesse: number
  /** Jeu laissé entre les billes du triangle. */
  jeu: number
}

/** Rangement du triangle, de la pointe (au loin) à la base (face à nous). La 8 est au centre de la base. */
export const TRIANGLE = [
  [1],
  [11, 4],
  [6, 13, 2],
  [15, 5, 12, 7],
  [10, 3, 8, 9, 14],
] as const

const RESTITUTION = 0.955
const BANDE_NORMALE = 0.8
const BANDE_TANGENTE = 0.97
const ROULEMENT = 0.011 * G
const GLISSEMENT = 0.55 * G

export type Table = {
  x: Float64Array
  y: Float64Array
  z: Float64Array
  vx: Float64Array
  vy: Float64Array
  vz: Float64Array
  /** Vitesse de roulement : égale à la vitesse quand la bille roule sans glisser. */
  rx: Float64Array
  rz: Float64Array
  q: Float64Array
  /** Poche où la bille est tombée, −1 si elle est sur le tapis. */
  poche: Int8Array
  /** Nombre de bandes touchées et de chocs reçus, pour choisir la casse. */
  bandes: Int16Array
  chocs: Int16Array
}

/** Tirage entier (mulberry32), identique partout. */
export function tirage(graine: number) {
  let a = graine | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const LIGNE_TETE = -44.4

export function dresser(c: Casse): Table {
  const t: Table = {
    x: new Float64Array(NB),
    y: new Float64Array(NB).fill(1),
    z: new Float64Array(NB),
    vx: new Float64Array(NB),
    vy: new Float64Array(NB),
    vz: new Float64Array(NB),
    rx: new Float64Array(NB),
    rz: new Float64Array(NB),
    q: new Float64Array(NB * 4),
    poche: new Int8Array(NB).fill(-1),
    bandes: new Int16Array(NB),
    chocs: new Int16Array(NB),
  }
  for (let i = 0; i < NB; i++) t.q[i * 4 + 3] = 1
  const alea = tirage(c.graine)
  const pas = Math.sqrt(3)
  TRIANGLE.forEach((rang, k) =>
    rang.forEach((n, j) => {
      t.x[n] = (2 * j - k) * (1 + c.jeu) + (alea() - 0.5) * c.jeu
      t.z[n] = k * pas * (1 + c.jeu) + (alea() - 0.5) * c.jeu
    }),
  )
  t.x[0] = c.x0
  t.z[0] = LIGNE_TETE
  const dx = c.visee - c.x0
  const dz = t.z[1] - LIGNE_TETE
  const d = Math.sqrt(dx * dx + dz * dz)
  t.vx[0] = t.rx[0] = (dx / d) * c.vitesse
  t.vz[0] = t.rz[0] = (dz / d) * c.vitesse
  return t
}

// Contact élastique (loi de Hertz) : un choc à 9 m/s dure environ un quart de milliseconde.
const RAIDEUR = 5.4e8
const AMORTI = 2.6e-4
const ax = new Float64Array(NB)
const az = new Float64Array(NB)

/**
 * La casse elle-même. Le triangle est tassé : les billes se compriment toutes ensemble et l'onde le traverse.
 * On résout donc les forces de contact, à un pas de dix microsecondes, le temps que le paquet se défasse.
 */
export function comprimer(t: Table, dt: number) {
  ax.fill(0)
  az.fill(0)
  for (let i = 0; i < NB; i++)
    for (let j = i + 1; j < NB; j++) {
      const dx = t.x[j] - t.x[i]
      const dz = t.z[j] - t.z[i]
      const d2 = dx * dx + dz * dz
      if (d2 >= 4) continue
      const d = Math.sqrt(d2)
      const nx = dx / d
      const nz = dz / d
      const creux = 2 - d
      const vn = (t.vx[j] - t.vx[i]) * nx + (t.vz[j] - t.vz[i]) * nz
      const force = RAIDEUR * creux * Math.sqrt(creux) * (1 - AMORTI * vn)
      if (force <= 0) continue
      ax[i] -= force * nx
      az[i] -= force * nz
      ax[j] += force * nx
      az[j] += force * nz
      if (!t.chocs[i]) t.chocs[i] = 1
      if (!t.chocs[j]) t.chocs[j] = 1
    }
  for (let i = 0; i < NB; i++) {
    t.vx[i] += ax[i] * dt
    t.vz[i] += az[i] * dt
    t.x[i] += t.vx[i] * dt
    t.z[i] += t.vz[i] * dt
    if (t.rx[i] !== 0 || t.rz[i] !== 0) tourner(t, i, dt)
  }
}

/** Un choc entre deux billes, avec séparation. Renvoie vrai si une impulsion a été échangée. */
function choc(t: Table, i: number, j: number, e: number) {
  const dx = t.x[j] - t.x[i]
  const dz = t.z[j] - t.z[i]
  const d2 = dx * dx + dz * dz
  if (d2 >= 4 || d2 === 0) return false
  const d = Math.sqrt(d2)
  const nx = dx / d
  const nz = dz / d
  const ecart = (2 - d) * 0.5
  t.x[i] -= nx * ecart
  t.z[i] -= nz * ecart
  t.x[j] += nx * ecart
  t.z[j] += nz * ecart
  const vn = (t.vx[j] - t.vx[i]) * nx + (t.vz[j] - t.vz[i]) * nz
  if (vn >= -1e-6) return false
  const imp = -0.5 * (1 + e) * vn
  t.vx[i] -= imp * nx
  t.vz[i] -= imp * nz
  t.vx[j] += imp * nx
  t.vz[j] += imp * nz
  if (imp > 0.5) {
    t.chocs[i]++
    t.chocs[j]++
  }
  return true
}

/** Le bec d'une bande : un point fixe. */
function bec(t: Table, i: number, px: number, pz: number) {
  const dx = t.x[i] - px
  const dz = t.z[i] - pz
  const d2 = dx * dx + dz * dz
  if (d2 >= 1 || d2 === 0) return
  const d = Math.sqrt(d2)
  const nx = dx / d
  const nz = dz / d
  t.x[i] = px + nx
  t.z[i] = pz + nz
  const vn = t.vx[i] * nx + t.vz[i] * nz
  if (vn >= 0) return
  t.vx[i] -= 1.7 * vn * nx
  t.vz[i] -= 1.7 * vn * nz
  t.bandes[i]++
}

function bandes(t: Table, i: number) {
  const { x: X, pied, tete, milieu } = TABLE
  const x = t.x[i]
  const z = t.z[i]
  const ax = x < 0 ? -x : x
  const auMilieu = z > milieu - BEC_MILIEU && z < milieu + BEC_MILIEU
  const auCoinZ = z > pied - BEC_COIN || z < tete + BEC_COIN
  if (ax > X - 1 && !auMilieu && !auCoinZ) {
    const s = x < 0 ? -1 : 1
    t.x[i] = s * (X - 1)
    if (t.vx[i] * s > 0) {
      t.vx[i] *= -BANDE_NORMALE
      t.vz[i] *= BANDE_TANGENTE
      t.rx[i] *= -0.4
      t.bandes[i]++
    }
  }
  if ((z > pied - 1 || z < tete + 1) && ax < X - BEC_COIN) {
    const s = z > 0 ? 1 : -1
    t.z[i] = s > 0 ? pied - 1 : tete + 1
    if (t.vz[i] * s > 0) {
      t.vz[i] *= -BANDE_NORMALE
      t.vx[i] *= BANDE_TANGENTE
      t.rz[i] *= -0.4
      t.bandes[i]++
    }
  }
  if (ax > X - 1.2) {
    const s = x < 0 ? -1 : 1
    bec(t, i, s * X, milieu - BEC_MILIEU)
    bec(t, i, s * X, milieu + BEC_MILIEU)
    bec(t, i, s * X, pied - BEC_COIN)
    bec(t, i, s * X, tete + BEC_COIN)
  }
  if (z > pied - 1.2) {
    bec(t, i, X - BEC_COIN, pied)
    bec(t, i, BEC_COIN - X, pied)
  } else if (z < tete + 1.2) {
    bec(t, i, X - BEC_COIN, tete)
    bec(t, i, BEC_COIN - X, tete)
  }
}

/** Chute dans une poche : pivot sur le bord arrondi, gravité, rebond sur la paroi. */
function tomber(t: Table, i: number, dt: number) {
  const p = POCHES[t.poche[i]]
  if (t.y[i] < -7) {
    t.vx[i] = t.vy[i] = t.vz[i] = 0
    return
  }
  t.vy[i] -= G * dt
  let dx = t.x[i] - p.x
  let dz = t.z[i] - p.z
  const d = Math.sqrt(dx * dx + dz * dz) || 1e-9
  dx /= d
  dz /= d
  // Bord du trou, côté tapis : la bille roule dessus avant de basculer.
  const cote = p.x < 0 ? -1 : 1
  if (dx * cote < 0.35) {
    const bx = t.x[i] - (p.x + dx * p.r)
    const bz = t.z[i] - (p.z + dz * p.r)
    const by = t.y[i]
    const l = Math.sqrt(bx * bx + by * by + bz * bz)
    if (l < 1 && by > -0.6) {
      const ux = bx / l
      const uy = by / l
      const uz = bz / l
      t.x[i] += ux * (1 - l)
      t.y[i] += uy * (1 - l)
      t.z[i] += uz * (1 - l)
      const vn = t.vx[i] * ux + t.vy[i] * uy + t.vz[i] * uz
      if (vn < 0) {
        t.vx[i] -= vn * ux
        t.vy[i] -= vn * uy
        t.vz[i] -= vn * uz
      }
    }
  }
  // Paroi du puits.
  if (d > p.r - 0.98 && (t.y[i] < 0.4 || dx * cote > 0)) {
    const vn = t.vx[i] * dx + t.vz[i] * dz
    if (vn > 0) {
      t.vx[i] = (t.vx[i] - 1.38 * vn * dx) * 0.9
      t.vz[i] = (t.vz[i] - 1.38 * vn * dz) * 0.9
    }
    const exces = d - (p.r - 0.98)
    t.x[i] -= dx * exces
    t.z[i] -= dz * exces
  }
}

/** Fait tourner la bille du chemin que son roulement a parcouru, sans glisser. */
function tourner(t: Table, i: number, dt: number) {
  // Axe horizontal perpendiculaire au déplacement, (rz, 0, −rx) ; demi-angle petit : cos ≈ 1 − a²/2.
  const a = t.rz[i] * dt * 0.5
  const c = -t.rx[i] * dt * 0.5
  if (a === 0 && c === 0) return
  const w = 1 - (a * a + c * c) * 0.5
  const { q } = t
  const o = i * 4
  const x = q[o]
  const y = q[o + 1]
  const z = q[o + 2]
  const s = q[o + 3]
  const nx = w * x + a * s - c * y
  const ny = w * y - a * z + c * x
  const nz = w * z + a * y + c * s
  const ns = w * s - a * x - c * z
  const n = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + ns * ns)
  q[o] = nx * n
  q[o + 1] = ny * n
  q[o + 2] = nz * n
  q[o + 3] = ns * n
}

/** Avance la partie d'un pas. `e` : restitution entre billes. */
export function avancer(t: Table, dt: number, e = RESTITUTION) {
  for (let i = 0; i < NB; i++) {
    t.x[i] += t.vx[i] * dt
    t.y[i] += t.vy[i] * dt
    t.z[i] += t.vz[i] * dt
  }
  for (let tour = 0; tour < 12; tour++) {
    let vu = false
    for (let i = 0; i < NB; i++) {
      if (t.poche[i] >= 0) continue
      for (let j = i + 1; j < NB; j++) if (t.poche[j] < 0 && choc(t, i, j, e)) vu = true
    }
    if (!vu) break
  }
  for (let i = 0; i < NB; i++) {
    if (t.poche[i] >= 0) {
      tomber(t, i, dt)
      tourner(t, i, dt)
      continue
    }
    bandes(t, i)
    for (let k = 0; k < POCHES.length; k++) {
      const p = POCHES[k]
      const dx = t.x[i] - p.x
      const dz = t.z[i] - p.z
      if (dx * dx + dz * dz < p.r * p.r) t.poche[i] = k
    }
    // Glissement jusqu'au roulement pur, puis simple résistance du tapis.
    const ux = t.vx[i] - t.rx[i]
    const uz = t.vz[i] - t.rz[i]
    const u = Math.sqrt(ux * ux + uz * uz)
    const pas = GLISSEMENT * dt
    if (u > pas * 3.5) {
      t.vx[i] -= (ux / u) * pas
      t.vz[i] -= (uz / u) * pas
      t.rx[i] += (ux / u) * pas * 2.5
      t.rz[i] += (uz / u) * pas * 2.5
    } else {
      const v = Math.sqrt(t.vx[i] * t.vx[i] + t.vz[i] * t.vz[i])
      const f = v > ROULEMENT * dt ? 1 - (ROULEMENT * dt) / v : 0
      t.rx[i] = t.vx[i] *= f
      t.rz[i] = t.vz[i] *= f
    }
    tourner(t, i, dt)
  }
}

/** Images de la bande par seconde de jeu. */
export const CADENCE = 400

export type Partie = {
  t: Table
  /** Numéro de l'image calculée. */
  n: number
  /** Image où le triangle est touché, −1 avant. */
  impact: number
}

export const commencer = (c: Casse): Partie => ({ t: dresser(c), n: 0, impact: -1 })

/** Calcule l'image suivante de la bande. Le pas est fin pendant la casse, plus large ensuite. */
export function imageSuivante(p: Partie, e?: number) {
  const { t } = p
  if (p.impact < 0) {
    for (let i = 1; i < NB; i++) {
      const dx = t.x[i] - t.x[0]
      const dz = t.z[i] - t.z[0]
      if (dx * dx + dz * dz < 8.5) p.impact = p.n
    }
  }
  const depuis = p.n - p.impact
  if (p.impact >= 0 && depuis < 4) {
    for (let k = 0; k < 250; k++) comprimer(t, 1e-5)
  } else {
    const pas = p.n < 200 ? 6 : 3
    for (let k = 0; k < pas; k++) avancer(t, 1 / (CADENCE * pas), e)
  }
  p.n++
}
