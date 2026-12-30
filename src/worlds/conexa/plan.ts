import { hasard, Lot, repere, rvb, type RVB } from "./outils"

/** Le plan du campus. 1 unité vaut 10 m ; x va vers la droite, z vers le bas de l'écran du téléphone. */

export const ECRAN = { l: 10, p: 21.65, r: 3.1 } as const
/** Demi-largeur de l'allée centrale et du bassin qui la longe. */
export const ALLEE = 1.75
export const BASSIN = { l: 0.55, z0: -12.4, z1: 15.4 } as const

export const FOOT = { x: -5.6, z: 11.9, l: 3.05, p: 4.72 } as const
export const COEUR = { x: -5.9, z: 0.75, t: 4.7 } as const
export const SCENE = { x: -5.8, z: -11.6 } as const
export const PLACE = { x: 5.1, z: -8.1 } as const
export const BOUTIQUE = { x: 4.1, z: -12.9, l: 1.2, p: 0.62, h: 0.92 } as const

export const T = {
  platre: rvb("#E9E3DA"),
  clair: rvb("#F5F1EA"),
  beton: rvb("#9C9B9E"),
  sombre: rvb("#3A3C44"),
  terre: rvb("#B8694A"),
  metal: rvb("#23252C"),
  bois: rvb("#A87447"),
  pelouse: rvb("#25432F"),
  haie: rvb("#1C3828"),
  dalle: rvb("#7D7F88"),
  panneau: rvb("#16233F"),
  blanc: rvb("#FFFFFF"),
  lampe: rvb("#FFC58A"),
} satisfies Record<string, RVB>

/** Genres de plaques posées au sol. */
export const SOL = { pelouse: 0, place: 1, jardin: 2, terrain: 3, bois: 4, platre: 5 } as const
/** Styles de façades. */
export const FACADE = { classes: 0, logements: 1, vitre: 2, claustra: 3, escalier: 4 } as const

export type Emprise = { x: number; z: number; hx: number; hz: number; angle: number; h: number; lumiere: number }

export class Chantier {
  readonly boites = new Lot()
  readonly batons = new Lot()
  readonly facades = new Lot()
  readonly plaques = new Lot()
  /** x, z, taille, graine */
  readonly arbres: number[] = []
  readonly palmiers: number[] = []
  /** x, z, hauteur */
  readonly lampes: number[] = []
  /** x, y, z, taille | r, v, b, zone (−1 : toujours allumé) */
  readonly halos: number[] = []
  readonly emprises: Emprise[] = []
  readonly fin: boolean

  constructor(fin: boolean) {
    this.fin = fin
  }

  facade(
    x: number, y: number, z: number, hx: number, hy: number, hz: number,
    o: { angle: number; cote: number; style: number; travee: number; etage: number; graine: number; part?: number; teinte?: RVB },
  ) {
    this.facades.poser(x, y + hy, z, hx, hy, hz, {
      r: 0, angle: o.angle, cote: o.cote, teinte: o.teinte ?? T.platre, s: o.style, p: o.graine, q: o.part ?? 1,
    })
    this.facades.plus.push(o.travee, o.etage, 0, 0)
  }

  emprise(x: number, z: number, hx: number, hz: number, h: number, angle = 0, lumiere = 0.8) {
    this.emprises.push({ x, z, hx, hz, angle, h, lumiere })
  }

  lampadaire(x: number, z: number, h = 0.46) {
    const cote = Math.sign(x)
    this.lampes.push(x, z, h)
    this.batons.poser(x, h / 2, z, 0.009, h / 2, 0.009, { teinte: T.metal, cote })
    this.boites.poser(x, h, z, 0.034, 0.02, 0.034, { r: 0.014, teinte: T.lampe, p: -1, q: 7, cote })
    this.halos.push(x, h, z, 0.62, 1, 0.66, 0.36, -1)
  }

  arbre(x: number, z: number, taille: number, graine: number) {
    this.arbres.push(x, z, taille, graine)
    this.batons.poser(x, taille * 0.32, z, 0.018 * taille + 0.004, taille * 0.32, 0.018 * taille + 0.004, { teinte: T.bois })
  }
}

type Batiment = {
  x: number
  z: number
  /** Longueur et profondeur. */
  l: number
  p: number
  etages: number
  angle?: number
  graine: number
  lames?: RVB
  part?: number
}

const ETAGE = 0.36
const RDC = 0.42

function toiture(c: Chantier, b: Batiment, y: number) {
  const angle = b.angle ?? 0
  const cote = Math.sign(b.x)
  const vers = repere(b.x, b.z, angle)
  const h = hasard(b.graine * 97 + 5)
  // acrotère
  for (const s of [-1, 1]) {
    const [ax, az] = vers(0, s * (b.p / 2 + 0.05))
    c.batons.poser(ax, y + 0.035, az, b.l / 2 + 0.07, 0.035, 0.014, { angle, cote, teinte: T.clair })
    const [bx, bz] = vers(s * (b.l / 2 + 0.056), 0)
    c.batons.poser(bx, y + 0.035, bz, 0.014, 0.035, b.p / 2 + 0.05, { angle, cote, teinte: T.clair })
  }
  // panneaux solaires
  const n = Math.floor((b.l - 1.6) / 0.42)
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) {
      if (h() < 0.12) continue
      const [x, z] = vers(-b.l / 2 + 1.3 + i * 0.42, s * b.p * 0.2)
      c.boites.poser(x, y + 0.045, z, 0.18, 0.012, b.p * 0.14, { angle, cote, teinte: T.panneau, r: 0.004 })
    }
  // édicule technique
  const [ex, ez] = vers(-b.l / 2 + 0.55, (h() - 0.5) * b.p * 0.3)
  c.boites.poser(ex, y + 0.11, ez, 0.26, 0.11, 0.2, { angle, cote, teinte: T.platre })
  const [gx, gz] = vers(-b.l / 2 + 0.95, b.p * 0.22)
  c.boites.poser(gx, y + 0.06, gz, 0.1, 0.06, 0.1, { angle, cote, teinte: T.beton, r: 0.03 })
}

/** Barre de cours : rez-de-chaussée vitré en retrait, dalles débordantes, lames verticales qui coupent le soleil. */
function barre(c: Chantier, b: Batiment) {
  const { x, z, l, p, etages, graine } = b
  const angle = b.angle ?? 0
  const cote = Math.sign(x)
  const vers = repere(x, z, angle)
  const y0 = 0.05 + RDC
  const h = etages * ETAGE
  c.emprise(x, z, l / 2, p / 2, y0 + h, angle)
  c.boites.poser(x, 0.025, z, l / 2 + 0.2, 0.025, p / 2 + 0.2, { angle, cote, teinte: T.dalle })
  c.facade(x, 0.05, z, l / 2 - 0.3, RDC / 2, p / 2 - 0.24, { angle, cote, style: FACADE.vitre, travee: 0.3, etage: RDC, graine: graine + 0.3, part: 1.5 })
  c.facade(x, y0, z, l / 2 - 0.04, h / 2, p / 2 - 0.04, { angle, cote, style: FACADE.classes, travee: 0.3, etage: ETAGE, graine, part: b.part ?? 1 })
  for (let i = 0; i <= etages; i++) {
    const bord = i === etages ? 0.1 : 0.07
    c.boites.poser(x, y0 + i * ETAGE, z, l / 2 + bord, i === etages ? 0.04 : 0.028, p / 2 + bord, {
      angle, cote, teinte: T.clair, r: 0.014, s: i === etages ? 0.2 : 0.55,
    })
  }
  const n = Math.round(l / 0.3)
  for (let i = 0; i <= n; i++) {
    const lx = -l / 2 + 0.03 + ((l - 0.06) * i) / n
    for (const s of [-1, 1]) {
      const [ax, az] = vers(lx, s * (p / 2 + 0.02))
      c.batons.poser(ax, y0 + h / 2, az, 0.013, h / 2, 0.05, { angle, cote, teinte: b.lames ?? T.platre, s: 0.7 })
      if (i % 2 === 0) {
        const [cx, cz] = vers(lx * 0.985, s * (p / 2 - 0.05))
        c.batons.poser(cx, 0.05 + RDC / 2, cz, 0.022, RDC / 2, 0.022, { angle, cote, teinte: T.clair, s: 0.4 })
      }
    }
  }
  // cage d'escalier en bout
  const [tx, tz] = vers(l / 2 - 0.02, -p * 0.12)
  c.facade(tx, 0, tz, 0.24, (y0 + h + 0.24) / 2, 0.3, { angle, cote, style: FACADE.escalier, travee: 0.6, etage: ETAGE / 2, graine: graine + 0.7, part: 2 })
  c.boites.poser(tx, y0 + h + 0.25, tz, 0.26, 0.02, 0.32, { angle, cote, teinte: T.clair })
  toiture(c, b, y0 + h + 0.04)
}

/** Résidence : loggias, refends et garde-corps, une lumière différente par chambre. */
function residence(c: Chantier, b: Batiment) {
  const { x, z, l, p, etages, graine } = b
  const angle = b.angle ?? 0
  const cote = Math.sign(x)
  const vers = repere(x, z, angle)
  const h = etages * ETAGE
  const y0 = 0.05
  const n = Math.round(l / 0.42)
  c.emprise(x, z, l / 2, p / 2, y0 + h, angle, 0.7)
  c.boites.poser(x, 0.025, z, l / 2 + 0.16, 0.025, p / 2 + 0.16, { angle, cote, teinte: T.dalle })
  c.facade(x, y0, z, l / 2 - 0.02, h / 2, p / 2 - 0.14, { angle, cote, style: FACADE.logements, travee: l / n, etage: ETAGE, graine, part: 0.95 })
  for (let i = 0; i <= etages; i++)
    c.boites.poser(x, y0 + i * ETAGE, z, l / 2 + 0.03, i === etages ? 0.035 : 0.022, p / 2 + 0.03, { angle, cote, teinte: T.clair, r: 0.012, s: 0.4 })
  for (const s of [-1, 1]) {
    for (let i = 0; i <= n; i++) {
      const [ax, az] = vers(-l / 2 + (l * i) / n, s * (p / 2 - 0.06))
      c.batons.poser(ax, y0 + h / 2, az, 0.012, h / 2, 0.08, { angle, cote, teinte: T.platre, s: 0.45 })
    }
    for (let i = 0; i < etages; i++) {
      const [ax, az] = vers(0, s * (p / 2 + 0.012))
      c.batons.poser(ax, y0 + i * ETAGE + 0.085, az, l / 2, 0.06, 0.008, { angle, cote, teinte: b.lames ?? T.terre })
    }
    const [mx, mz] = vers(s * (l / 2 + 0.01), 0)
    c.boites.poser(mx, y0 + h / 2, mz, 0.03, h / 2 + 0.03, p / 2 + 0.02, { angle, cote, teinte: T.platre, r: 0.012 })
  }
  toiture(c, b, y0 + h + 0.03)
}

/** Pavillon aux angles ronds, tout en verre sous un grand toit : le restaurant. */
function halle(c: Chantier, x: number, z: number, hx: number, hz: number, graine: number) {
  const cote = Math.sign(x)
  const h = 0.62
  c.emprise(x, z, hx, hz, h, 0, 1.2)
  c.plaques.poser(x, 0.03, z, hx + 0.34, 0.03, hz + 0.34, { r: 0.7, cote, teinte: T.dalle, p: SOL.place })
  c.facade(x, 0.06, z, hx - 0.12, h / 2, hz - 0.12, { angle: 0, cote, style: FACADE.vitre, travee: 0.26, etage: h, graine, part: 3 })
  c.plaques.poser(x, 0.06 + h + 0.04, z, hx + 0.28, 0.04, hz + 0.28, { r: 0.6, cote, teinte: T.clair, p: SOL.platre, s: 0.7 })
  c.plaques.poser(x, 0.06 + h + 0.14, z, hx * 0.5, 0.06, hz * 0.5, { r: 0.4, cote, teinte: T.platre, p: SOL.platre })
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      const t = -1 + (2 * i) / 5
      c.batons.poser(x + t * (hx + 0.06), 0.06 + h / 2, z + s * (hz + 0.12), 0.014, h / 2, 0.014, { cote, teinte: T.clair, s: 0.5 })
      c.batons.poser(x + s * (hx + 0.12), 0.06 + h / 2, z + t * (hz + 0.06), 0.014, h / 2, 0.014, { cote, teinte: T.clair, s: 0.5 })
    }
}

/** Laboratoires : un cube de claustras en terre cuite, éclairé de l'intérieur. */
function labo(c: Chantier, x: number, z: number, hx: number, hz: number, etages: number, graine: number) {
  const cote = Math.sign(x)
  const h = etages * ETAGE
  c.emprise(x, z, hx, hz, h + 0.4)
  c.boites.poser(x, 0.025, z, hx + 0.2, 0.025, hz + 0.2, { cote, teinte: T.dalle })
  c.facade(x, 0.05, z, hx - 0.16, RDC / 2, hz - 0.16, { angle: 0, cote, style: FACADE.vitre, travee: 0.28, etage: RDC, graine, part: 2 })
  c.facade(x, 0.05 + RDC, z, hx, h / 2, hz, { angle: 0, cote, style: FACADE.claustra, travee: 0.32, etage: ETAGE, graine: graine + 0.4, teinte: T.terre, part: 1.4 })
  c.boites.poser(x, 0.05 + RDC, z, hx + 0.04, 0.026, hz + 0.04, { cote, teinte: T.clair, s: 0.7 })
  c.boites.poser(x, 0.07 + RDC + h, z, hx + 0.05, 0.03, hz + 0.05, { cote, teinte: T.clair })
  c.boites.poser(x + 0.2, 0.2 + RDC + h, z - 0.2, hx * 0.42, 0.11, hz * 0.42, { cote, teinte: T.platre })
}

/** Bibliothèque : deux ailes à colonnade de part et d'autre d'une grande porte en arche. */
function bibliotheque(c: Chantier, z: number) {
  const h = 1.5
  for (const s of [-1, 1]) {
    const x = s * 4
    const hx = 2.55
    c.emprise(x, z, hx, 0.85, h + 0.3, 0, 1.2)
    c.boites.poser(x, 0.05, z + 0.15, hx + 0.2, 0.05, 1.2, { cote: s, teinte: T.dalle })
    c.boites.poser(x, 0.02, z + 0.3, hx + 0.3, 0.02, 1.25, { cote: s, teinte: T.dalle })
    c.facade(x, 0.1, z, hx - 0.06, h / 2, 0.72, { angle: 0, cote: s, style: FACADE.vitre, travee: 0.36, etage: h / 2, graine: 40 + s, part: 3 })
    c.boites.poser(x, 0.1 + h / 2, z, hx - 0.03, 0.03, 0.76, { cote: s, teinte: T.clair, s: 0.8 })
    c.boites.poser(x, 0.1 + h + 0.08, z + 0.12, hx + 0.12, 0.08, 1.12, { cote: s, teinte: T.clair, s: 0.8, r: 0.02 })
    c.boites.poser(x + s * 0.3, 0.1 + h + 0.28, z - 0.1, hx * 0.62, 0.12, 0.5, { cote: s, teinte: T.platre })
    for (let i = 0; i <= 11; i++) {
      const cx = x - hx + 0.06 + (i * (2 * hx - 0.12)) / 11
      c.batons.poser(cx, 0.1 + h / 2, z + 1.08, 0.024, h / 2, 0.05, { cote: s, teinte: T.clair, s: 0.9 })
    }
  }
}

/** L'amphithéâtre en plein air : gradins en arc, tournés vers la scène. */
function gradins(c: Chantier) {
  const { x, z } = SCENE
  const cote = -1
  c.plaques.poser(x, 0.03, z + 1.4, 3.85, 0.03, 4.3, { r: 1.5, cote, teinte: T.pelouse, p: SOL.pelouse })
  c.plaques.poser(x, 0.045, z + 0.1, 1.72, 0.03, 1.72, { r: 1.72, cote, teinte: T.dalle, p: SOL.place })
  const rangs = 7
  for (let i = 0; i < rangs; i++) {
    const r = 1.62 + i * 0.29
    const y = 0.1 + i * 0.105
    const pas = 0.3 / r
    const n = Math.floor((2 * 1.62) / pas)
    for (let k = 0; k < n; k++) {
      const a = -1.62 + (k + 0.5) * ((2 * 1.62) / n)
      const couloir = [0, 0.86, -0.86].some((v) => Math.abs(a - v) < 0.09 / r + 0.035)
      const demi = (r * (2 * 1.62)) / n / 2 - 0.006
      const haut = couloir ? y - 0.05 : y
      c.boites.poser(x + r * Math.sin(a), haut / 2, z + r * Math.cos(a), demi, haut / 2, 0.146, {
        angle: a, cote, teinte: couloir ? T.beton : T.platre, r: 0.012,
      })
    }
  }
  c.emprise(x, z + 2.9, 2.6, 0.5, 0.6, 0, 0)
  c.emprise(x - 2.6, z + 1, 0.55, 1.5, 0.55, 0, 0)
  c.emprise(x + 2.6, z + 1, 0.55, 1.5, 0.55, 0, 0)
  // plateau
  c.plaques.poser(x, 0.1, z - 1.0, 1.55, 0.1, 0.78, { r: 0.24, cote, teinte: T.bois, p: SOL.bois })
}

/** Terrain, buts, tribune et mâts d'éclairage. */
function stade(c: Chantier) {
  const { x, z, l, p } = FOOT
  const cote = -1
  c.plaques.poser(x, 0.02, z, l + 0.36, 0.02, p + 0.42, { r: 0.3, cote, teinte: rvb("#1B2F26"), p: SOL.pelouse, q: 1 })
  c.plaques.poser(x, 0.03, z, l + 0.12, 0.02, p + 0.12, { r: 0.08, cote, teinte: rvb("#1E6B3C"), p: SOL.terrain })
  for (const s of [-1, 1]) {
    const zb = z + s * p
    const o = { cote, teinte: T.blanc, p: 0, q: 0.35 }
    for (const t of [-0.37, 0.37]) c.batons.poser(x + t, 0.17, zb, 0.012, 0.125, 0.012, o)
    c.batons.poser(x, 0.295, zb, 0.382, 0.012, 0.012, o)
    for (let i = 0; i <= 8; i++) c.batons.poser(x - 0.37 + (i * 0.74) / 8, 0.14, zb + s * 0.2, 0.0025, 0.1, 0.0025, { ...o, q: 0.12 })
    for (let i = 0; i <= 3; i++) c.batons.poser(x, 0.06 + i * 0.06, zb + s * 0.2, 0.37, 0.0025, 0.0025, { ...o, q: 0.12 })
    // mâts
    for (const t of [-1, 1]) {
      const mx = x + t * (l + 0.24)
      const mz = z + s * (p - 0.5)
      c.batons.poser(mx, 1.3, mz, 0.022, 1.3, 0.022, { cote, teinte: T.metal })
      const angle = Math.atan2(-t * 1.4, -s)
      for (let i = 0; i < 2; i++)
        for (let k = 0; k < 4; k++) {
          const [ax, az] = repere(mx, mz, angle)((k - 1.5) * 0.105, 0.04)
          c.boites.poser(ax, 2.58 + i * 0.1, az, 0.044, 0.04, 0.02, { angle, cote, teinte: rvb("#F2FFF4"), p: 0, q: 11, r: 0.012 })
        }
      c.boites.poser(mx, 2.63, mz, 0.24, 0.11, 0.02, { angle, cote, teinte: T.metal })
    }
  }
  // tribune
  for (let i = 0; i < 4; i++)
    c.boites.poser(x - l - 0.56 - i * 0.13, 0.05 + i * 0.05, z, 0.065, 0.05 + i * 0.05, 2.5, { cote, teinte: T.platre, r: 0.01 })
  c.emprise(x - l - 0.75, z, 0.2, 2.5, 0.35, 0, 0)
  // bancs de touche
  for (const s of [-1, 1]) {
    c.boites.poser(x + l + 0.25, 0.1, z + s * 1.1, 0.06, 0.06, 0.36, { cote, teinte: T.metal, r: 0.03 })
  }
}

function jardin(c: Chantier) {
  const { x, z, t } = COEUR
  c.plaques.poser(x, 0.03, z, 3.72, 0.03, 3.5, { r: 0.8, cote: -1, teinte: T.haie, p: SOL.jardin })
  const h = hasard(12)
  // le grand arbre du creux, et la haie qui sépare les deux promeneurs
  c.arbre(x, z - 0.5 * t - 0.05, 1.35, 0.13)
  for (let i = 0; i < 7; i++) c.boites.poser(x, 0.13, z - 0.42 * t + i * 0.2, 0.06, 0.08, 0.095, { cote: -1, teinte: T.haie, r: 0.04 })
  const bosquets: [number, number, number][] = [
    [-3.2, -2.9, 1.0], [-2.7, -3.15, 0.75], [3.25, -2.8, 0.95], [2.8, -3.1, 0.7], [-3.35, 2.3, 0.9], [-2.9, 2.85, 1.1],
    [-2.3, 3.1, 0.7], [3.3, 2.2, 0.8], [2.95, 2.9, 1.05], [2.35, 3.15, 0.75], [-1.05, -0.9, 0.8], [1.15, -1.0, 0.72],
    [-0.62, 0.35, 0.6], [0.72, 0.42, 0.66], [-3.4, -0.2, 0.7], [3.42, -0.4, 0.75],
  ]
  for (const [dx, dz, s] of bosquets) c.arbre(x + dx, z + dz, s, h())
  for (const [dx, dz, a] of [[0.55, 2.72, 0.5], [-0.55, 2.72, -0.5], [-2.95, -0.9, 1.4], [2.95, -0.9, -1.4]] as const)
    c.boites.poser(x + dx, 0.1, z + dz, 0.17, 0.018, 0.05, { angle: a, cote: -1, teinte: T.bois, r: 0.01 })
}

/** La place des services : arbres, tables, petits kiosques. */
function place(c: Chantier) {
  const { x, z } = PLACE
  c.plaques.poser(x, 0.02, z, 2.6, 0.02, 2.75, { r: 0.5, teinte: T.dalle, p: SOL.place })
  c.plaques.poser(x, 0.045, z, 0.82, 0.03, 0.82, { r: 0.82, teinte: T.pelouse, p: SOL.pelouse })
  c.arbre(x, z, 1.3, 0.77)
  for (const [dx, dz, s] of [[2.1, -2.2, 0.75], [-2.15, 2.2, 0.85], [2.1, 2.25, 0.7]] as const) c.arbre(x + dx, z + dz, s, dx * 0.31 + 2)
  for (const [dx, dz] of [[-1.5, -0.7], [1.45, 0.9], [-0.9, 1.6], [1.2, -1.5]] as const) {
    c.plaques.poser(x + dx, 0.13, z + dz, 0.13, 0.01, 0.13, { r: 0.13, teinte: T.clair, p: SOL.platre })
    c.batons.poser(x + dx, 0.08, z + dz, 0.012, 0.05, 0.012, { teinte: T.metal })
    for (let k = 0; k < 4; k++)
      c.boites.poser(x + dx + 0.24 * Math.cos(k * 1.57 + dx), 0.075, z + dz + 0.24 * Math.sin(k * 1.57 + dx), 0.045, 0.03, 0.045, { teinte: T.bois, r: 0.02 })
  }
}

/** Les commerces au bout de l'allée. Le rideau et le store de la boutique partenaire sont montés à part. */
function commerces(c: Chantier) {
  const { x, z, l, p, h } = BOUTIQUE
  const mur = { teinte: T.platre, r: 0.014 }
  c.boites.poser(x + 1.2, 0.03, z + 0.12, 2.65, 0.03, p + 0.5, { teinte: T.dalle })
  c.emprise(x + 1.2, z, 2.4, p, h + 0.25, 0, 0.1)
  // la boutique : murs, fond, linteau
  c.boites.poser(x, h / 2 + 0.06, z - p + 0.03, l, h / 2, 0.03, mur)
  for (const s of [-1, 1]) c.boites.poser(x + s * (l - 0.03), h / 2 + 0.06, z, 0.035, h / 2, p, mur)
  c.boites.poser(x, h + 0.02, z + p - 0.03, l, 0.12, 0.04, mur)
  c.boites.poser(x, h + 0.16, z + 0.02, l + 0.06, 0.03, p + 0.08, { teinte: T.clair })
  // voisines fermées
  const xv = x + l + 1.22
  c.boites.poser(xv, h / 2 + 0.03, z - 0.04, 1.2, h / 2 - 0.02, p - 0.05, mur)
  c.boites.poser(xv, h + 0.08, z, 1.26, 0.03, p + 0.06, { teinte: T.clair })
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) c.boites.poser(xv + s * 0.58, 0.12 + i * 0.066, z + p - 0.07, 0.46, 0.028, 0.012, { teinte: T.beton, r: 0.01 })
  // édicules de toit
  c.boites.poser(x + 0.5, h + 0.27, z - 0.2, 0.2, 0.08, 0.16, { teinte: T.beton })
  c.boites.poser(xv - 0.4, h + 0.18, z, 0.3, 0.07, 0.18, { teinte: T.platre })
}

export function construire(fin: boolean) {
  const c = new Chantier(fin)

  // colonne de droite, de l'entrée vers le fond
  barre(c, { x: 5.9, z: 15.7, l: 6.3, p: 1.45, etages: 3, graine: 3 })
  residence(c, { x: 8.55, z: 10.4, l: 6, p: 1.35, etages: 6, angle: Math.PI / 2, graine: 8 })
  halle(c, 4.55, 10.9, 1.3, 1.15, 5)
  barre(c, { x: 5.9, z: 6.2, l: 6.3, p: 1.45, etages: 4, graine: 11, lames: T.terre })
  residence(c, { x: 8.55, z: 1.2, l: 6, p: 1.35, etages: 5, angle: Math.PI / 2, graine: 17, lames: T.platre })
  labo(c, 4.45, 1.9, 1.2, 1.2, 2, 21)
  barre(c, { x: 5.9, z: -3.7, l: 6.3, p: 1.45, etages: 4, graine: 24 })
  residence(c, { x: 8.7, z: -8.3, l: 6.2, p: 1.3, etages: 6, angle: Math.PI / 2, graine: 29 })
  commerces(c)

  // colonne de gauche
  stade(c)
  barre(c, { x: -5.8, z: 5.5, l: 5.8, p: 1.1, etages: 2, graine: 33 })
  jardin(c)
  barre(c, { x: -5.9, z: -4.4, l: 6.1, p: 1.4, etages: 4, graine: 37, lames: T.terre })
  gradins(c)
  place(c)
  bibliotheque(c, -16.6)

  // pelouses des cours
  const pelouse = (x: number, z: number, hx: number, hz: number, r = 0.25) =>
    c.plaques.poser(x, 0.025, z, hx, 0.025, hz, { r, teinte: T.pelouse, p: SOL.pelouse })
  pelouse(5.05, 13.45, 2.3, 0.72)
  pelouse(5.05, 8.25, 2.3, 0.72)
  pelouse(5.05, 4.25, 2.3, 0.55)
  pelouse(5.05, -0.95, 2.3, 1.2)
  pelouse(-3.4, -14.7, 1.9, 0.42, 0.2)
  pelouse(3.4, -14.75, 1.9, 0.36, 0.2)
  pelouse(-4.4, -18.35, 4.3, 0.5, 0.3)
  pelouse(4.4, -18.35, 4.3, 0.5, 0.3)

  // arbres des cours
  const h = hasard(77)
  const rangee = (x: number, z: number, n: number, dx: number, dz: number, t = 0.8) => {
    for (let i = 0; i < n; i++) c.arbre(x + dx * i + (h() - 0.5) * 0.16, z + dz * i + (h() - 0.5) * 0.16, t * (0.8 + h() * 0.45), h())
  }
  rangee(3.2, 13.5, 6, 0.75, 0)
  rangee(3.3, 8.2, 5, 0.85, 0)
  rangee(3.4, 4.3, 5, 0.85, 0, 0.7)
  rangee(3.2, -0.5, 5, 0.9, 0)
  rangee(3.7, -1.5, 4, 0.9, 0, 0.65)
  rangee(-8.3, -18.35, 9, 0.95, 0, 0.95)
  rangee(0.7, -18.35, 9, 0.95, 0, 0.95)
  rangee(-9.3, -6.2, 5, 0, -1.7, 0.85)
  rangee(-2.45, -6.6, 2, 0.05, -1.5, 0.7)
  rangee(9.72, 17, 3, 0, -1.4, 0.7)
  rangee(9.72, 5.6, 2, 0, -1, 0.65)

  // l'allée centrale : bandes plantées, palmiers, lampadaires, margelle du bassin
  for (const s of [-1, 1]) {
    for (const [a, b] of [[7.1, 16.6], [-2.5, 5.9], [-12.6, -3.6]] as const)
      c.plaques.poser(s * 1.98, 0.03, (a + b) / 2, 0.2, 0.03, (b - a) / 2, { r: 0.2, cote: s, teinte: T.pelouse, p: SOL.pelouse })
    for (let z = 16; z > -12.8; z -= 1.9) {
      if (Math.abs(z - 6.5) < 0.5 || Math.abs(z + 3) < 0.4) continue
      c.palmiers.push(s * 1.98, z, 0.95 + h() * 0.3, h())
    }
    for (let z = 15.05; z > -13; z -= 1.9) c.lampadaire(s * 1.7, z)
    c.batons.poser(s * (BASSIN.l + 0.03), 0.02, (BASSIN.z0 + BASSIN.z1) / 2, 0.03, 0.02, (BASSIN.z1 - BASSIN.z0) / 2 + 0.06, { cote: s, teinte: T.clair })
  }

  // lampadaires des cours et des chemins
  for (const [x, z] of [
    [-2.35, 17.3], [-5.6, 17.35], [-8.8, 17.2], [2.6, 14.3], [6, 14.2], [7.4, 12.2], [7.4, 8.8], [2.7, 9.2], [2.6, 7.4], [5, 7.4],
    [2.6, 4.9], [5.4, 3.4], [7.3, 2.6], [7.3, -0.6], [3, -2.3], [6.2, -2.3], [2.7, -5], [5.4, -5], [7.6, -6.4], [7.6, -9.8],
    [2.7, -11], [6.6, -11.6], [-3, 4.6], [-6, 4.6], [-8.8, 4.5], [-3, -3.2], [-6, -3.2], [-8.8, -3.2], [-3, -5.6], [-6.4, -5.7],
    [-9.2, -5.6], [-5, -15.1], [-2.2, -15.1], [2.2, -15.1], [5, -15.1], [-9.4, -14.6],
  ] as const) c.lampadaire(x, z, 0.4)

  return c
}
