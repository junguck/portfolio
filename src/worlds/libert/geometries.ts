import * as THREE from "three"

/** Demi-dos, mors (la charnière) et plat de la jaquette, mesurés le long de la couverture. */
export const DEMI_DOS = 0.1066
export const MORS = 0.08
export const PLAT = 0.995
export const DEMI_JAQUETTE = DEMI_DOS + MORS + PLAT
export const CARTON = 0.03
export const DEMI_HAUT = 0.775

type V3 = readonly [number, number, number]
type Sommet = { p: V3; n: V3; valeurs: number[] }

/** Accumule des quadrilatères et les oriente seul vers leur normale. `valeurs` part tel quel dans les attributs. */
function atelier() {
  const p: number[] = []
  const n: number[] = []
  const valeurs: number[][] = []
  const index: number[] = []
  const quad = (a: Sommet, b: Sommet, c: Sommet, d: Sommet) => {
    const k = p.length / 3
    for (const s of [a, b, c, d]) {
      p.push(...s.p)
      n.push(...s.n)
      valeurs.push(s.valeurs)
    }
    const u = [c.p[0] - a.p[0], c.p[1] - a.p[1], c.p[2] - a.p[2]]
    const v = [d.p[0] - b.p[0], d.p[1] - b.p[1], d.p[2] - b.p[2]]
    const m = [0, 1, 2].map((i) => a.n[i] + b.n[i] + c.n[i] + d.n[i])
    const sens =
      (u[1] * v[2] - u[2] * v[1]) * m[0] + (u[2] * v[0] - u[0] * v[2]) * m[1] + (u[0] * v[1] - u[1] * v[0]) * m[2]
    if (sens >= 0) index.push(k, k + 1, k + 2, k, k + 2, k + 3)
    else index.push(k, k + 2, k + 1, k, k + 3, k + 2)
  }
  const finir = (noms: [string, number][]) => {
    const g = new THREE.InstancedBufferGeometry()
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3))
    g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3))
    let d = 0
    for (const [nom, taille] of noms) {
      const debut = d
      g.setAttribute(nom, new THREE.Float32BufferAttribute(valeurs.flatMap((v) => v.slice(debut, debut + taille)), taille))
      d += taille
    }
    g.setIndex(index)
    return g
  }
  return { quad, finir }
}

/** Feuille volante : une grille, courbée ensuite dans le nuanceur. */
export function feuille(nx: number, ny: number) {
  const plan = new THREE.PlaneGeometry(1, 1.5, nx, ny)
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute("position", plan.getAttribute("position"))
  g.setAttribute("uv", plan.getAttribute("uv"))
  g.setIndex(plan.getIndex())
  return g
}

/** Cahier ou page reliée : x de la racine (0) au bord libre (1), z dans l'épaisseur (−0,5 → 0,5). aFace : 0 recto, 1 verso, 2 tranche. */
export function pageReliee(pas: number) {
  const a = atelier()
  const s = (x: number, y: number, z: number, n: V3, f: number): Sommet => ({ p: [x, y, z], n, valeurs: [f] })
  for (let i = 0; i < pas; i++) {
    // Plus de segments près de la racine, là où la page plie
    const x0 = Math.pow(i / pas, 1.4)
    const x1 = Math.pow((i + 1) / pas, 1.4)
    for (const z of [0.5, -0.5]) {
      const n: V3 = [0, 0, Math.sign(z)]
      const f = z > 0 ? 0 : 1
      a.quad(s(x0, -0.75, z, n, f), s(x1, -0.75, z, n, f), s(x1, 0.75, z, n, f), s(x0, 0.75, z, n, f))
    }
    for (const y of [0.75, -0.75]) {
      const n: V3 = [0, Math.sign(y), 0]
      a.quad(s(x0, y, -0.5, n, 2), s(x1, y, -0.5, n, 2), s(x1, y, 0.5, n, 2), s(x0, y, 0.5, n, 2))
    }
  }
  for (const x of [0, 1]) {
    const n: V3 = [x ? 1 : -1, 0, 0]
    a.quad(s(x, -0.75, -0.5, n, 2), s(x, 0.75, -0.5, n, 2), s(x, 0.75, 0.5, n, 2), s(x, -0.75, 0.5, n, 2))
  }
  return a.finir([["aFace", 1]])
}

/** Jaquette à plat : x le long de la couverture (dos au milieu), z = écart à la face intérieure. Le nuanceur la plie. */
export function jaquettePliante() {
  const a = atelier()
  const S = DEMI_JAQUETTE
  const b = 0.009
  // Le dos est fendu au milieu : au départ, les deux moitiés du livre se séparent
  const abscisses = [0.00005]
  for (let i = 1; i <= 6; i++) abscisses.push((DEMI_DOS * i) / 6)
  for (let i = 1; i <= 8; i++) abscisses.push(DEMI_DOS + (MORS * i) / 8)
  abscisses.push(DEMI_DOS + MORS + 0.03, 0.5, 0.85, S - b, S)
  const xs = [...abscisses.map((x) => -x).reverse(), ...abscisses]
  const ys = [-DEMI_HAUT, -DEMI_HAUT + b, DEMI_HAUT - b, DEMI_HAUT]
  const dehors = (x: number, y: number): Sommet => {
    const bx = Math.abs(x) > S - b / 2 ? Math.sign(x) : 0
    const by = Math.abs(y) > DEMI_HAUT - b / 2 ? Math.sign(y) : 0
    const l = Math.hypot(bx, by, 1)
    return { p: [x, y, CARTON - (bx || by ? b : 0)], n: [bx / l, by / l, 1 / l], valeurs: [0] }
  }
  const s = (x: number, y: number, z: number, n: V3, f: number): Sommet => ({ p: [x, y, z], n, valeurs: [f] })
  for (let i = 0; i < xs.length - 1; i++) {
    const [x0, x1] = [xs[i], xs[i + 1]]
    if (x0 < 0 && x1 > 0) continue
    for (let j = 0; j < 3; j++) a.quad(dehors(x0, ys[j]), dehors(x1, ys[j]), dehors(x1, ys[j + 1]), dehors(x0, ys[j + 1]))
    const d: V3 = [0, 0, -1]
    a.quad(s(x0, -DEMI_HAUT, 0, d, 1), s(x1, -DEMI_HAUT, 0, d, 1), s(x1, DEMI_HAUT, 0, d, 1), s(x0, DEMI_HAUT, 0, d, 1))
    for (const y of [-DEMI_HAUT, DEMI_HAUT]) {
      const n: V3 = [0, Math.sign(y), 0]
      a.quad(s(x0, y, 0, n, 2), s(x1, y, 0, n, 2), s(x1, y, CARTON - b, n, 2), s(x0, y, CARTON - b, n, 2))
    }
  }
  for (const x of [-S, S]) {
    const n: V3 = [Math.sign(x), 0, 0]
    a.quad(s(x, -DEMI_HAUT, 0, n, 2), s(x, DEMI_HAUT, 0, n, 2), s(x, DEMI_HAUT, CARTON - b, n, 2), s(x, -DEMI_HAUT, CARTON - b, n, 2))
  }
  return a.finir([["aFace", 1]])
}

/**
 * Livre fermé, étirable sans déformer ses détails : sommet = aCoin × demi-dimensions + aDecal.
 * Dos vers −x, plat avant vers +z. aFace : 0 plat avant, 1 plat arrière, 2 dos, 3 carton, 4 tranche.
 */
export function livreFerme(arc: number) {
  const a = atelier()
  const [hx, hy, hz] = [0.52, 0.78, 0.14]
  const b = 0.012
  const e = 0.03
  type P = [number, number, number, number] // coin x, décalage x, coin z, décalage z
  const s = (c: V3, d: V3, n: V3, u: number, v: number, f: number): Sommet => ({
    p: [c[0] * hx + d[0], c[1] * hy + d[1], c[2] * hz + d[2]],
    n,
    valeurs: [...c, ...d, u, v, f],
  })
  const plat: P[] = [
    [1, 0, 1, -b], [1, -b, 1, 0], [-1, 0.1, 1, 0], [-1, 0.08, 1, -0.006], [-1, 0.058, 1, -0.017], [-1, 0.036, 1, -0.014], [-1, 0.014, 1, 0],
  ]
  const dos: P[] = []
  for (let i = 0; i <= arc; i++) {
    const t = (i / arc) * Math.PI
    dos.push([-1, 0.014 - 0.06 * Math.sin(t), Math.cos(t), 0])
  }
  const profil = (ligne: P[], face: number, miroir: number) => {
    const xz = ligne.map(([cx, dx, cz, dz]) => [cx * hx + dx, (cz * hz + dz) * miroir])
    const normales = ligne.map((_, i) => {
      let nx = 0
      let nz = 0
      for (const j of [i - 1, i]) {
        if (j < 0 || j >= ligne.length - 1) continue
        // Normale vers l'extérieur, pondérée par la longueur du segment
        nx += (xz[j + 1][1] - xz[j][1]) * miroir
        nz += -(xz[j + 1][0] - xz[j][0]) * miroir
      }
      const l = Math.hypot(nx, nz)
      return [nx / l, nz / l]
    })
    const point = (i: number, r: number): Sommet => {
      const [cx, dx, cz, dz] = ligne[i]
      const [nx, nz] = normales[i]
      const y = r < 2 ? -1 : 1
      const bord = r === 0 || r === 3
      const q = bord ? 0.7071 : 1
      return s(
        [cx, y, cz * miroir],
        [dx - (bord ? nx * b : 0), bord ? 0 : -y * b, dz * miroir - (bord ? nz * b : 0)],
        [nx * q, bord ? y * q : 0, nz * q],
        face === 2 ? i / (ligne.length - 1) : (xz[i][0] / hx) * 0.5 + 0.5,
        y * 0.5 + 0.5,
        face,
      )
    }
    for (let i = 0; i < ligne.length - 1; i++)
      for (let r = 0; r < 3; r++) a.quad(point(i, r), point(i + 1, r), point(i + 1, r + 1), point(i, r + 1))
  }
  profil(plat, 0, 1)
  profil(plat, 1, -1)
  profil(dos, 2, 1)
  for (const m of [1, -1]) {
    // Épaisseur et intérieur des cartons
    const n: V3 = [0, 0, -m]
    a.quad(s([-1, -1, m], [0.05, 0, -e * m], n, 0, 0, 3), s([1, -1, m], [0, 0, -e * m], n, 0, 0, 3), s([1, 1, m], [0, 0, -e * m], n, 0, 0, 3), s([-1, 1, m], [0.05, 0, -e * m], n, 0, 0, 3))
    for (const y of [-1, 1]) {
      const h: V3 = [0, y, 0]
      a.quad(s([-1, y, m], [0.04, 0, -e * m], h, 0, 0, 3), s([1, y, m], [0, 0, -e * m], h, 0, 0, 3), s([1, y, m], [0, 0, -b * m], h, 0, 0, 3), s([-1, y, m], [0.04, 0, -b * m], h, 0, 0, 3))
    }
    const d: V3 = [1, 0, 0]
    a.quad(s([1, -1, m], [0, 0, -e * m], d, 0, 0, 3), s([1, 1, m], [0, 0, -e * m], d, 0, 0, 3), s([1, 1, m], [0, 0, -b * m], d, 0, 0, 3), s([1, -1, m], [0, 0, -b * m], d, 0, 0, 3))
  }
  // Bloc de pages : gouttière creuse, dos arrondi, coiffes fermées
  const pas = 4
  for (let i = 0; i < pas; i++) {
    const z = (k: number) => (k / pas) * 2 - 1
    const creux = (k: number) => -0.026 - 0.04 * (1 - z(k) ** 2)
    const dz = (k: number) => -z(k) * e
    const nx = (k: number): V3 => {
      const p = -z(k) * 0.35
      const l = Math.hypot(1, p)
      return [1 / l, 0, p / l]
    }
    const g = (k: number, y: number) => s([1, y, z(k)], [creux(k), -0.024 * y, dz(k)], nx(k), y, 0, 4)
    a.quad(g(i, -1), g(i + 1, -1), g(i + 1, 1), g(i, 1))
    for (const y of [-1, 1]) {
      const n: V3 = [0, y, 0]
      const t = (k: number, bout: boolean) =>
        s([bout ? 1 : -1, y, z(k)], [bout ? creux(k) : 0.02 - 0.05 * (1 - z(k) ** 2), -0.024 * y, dz(k)], n, bout ? 1 : -1, 0, 4)
      a.quad(t(i, false), t(i, true), t(i + 1, true), t(i + 1, false))
    }
  }
  return a.finir([["aCoin", 3], ["aDecal", 3], ["aUv", 3]])
}
