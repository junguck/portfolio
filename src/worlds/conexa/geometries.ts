import * as THREE from "three"
import type { Lot, RVB } from "./outils"

type Sommets = { position: number[]; normal: number[]; index: number[] }

function assembler({ position, normal, index }: Sommets) {
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3))
  g.setIndex(index)
  return g
}

/**
 * Boîte aux arêtes biseautées : 24 sommets, 44 triangles. `position` ne contient que des signes et `normal` l'axe de la
 * face ; le nuanceur en déduit la forme, si bien que le biseau garde la même taille quelles que soient les dimensions.
 */
export function boiteBiseautee() {
  const s: Sommets = { position: [], normal: [], index: [] }
  const signe = (coin: number, axe: number) => ((coin >> axe) & 1 ? 1 : -1)
  for (let coin = 0; coin < 8; coin++)
    for (let axe = 0; axe < 3; axe++) {
      s.position.push(signe(coin, 0), signe(coin, 1), signe(coin, 2))
      s.normal.push(axe === 0 ? signe(coin, 0) : 0, axe === 1 ? signe(coin, 1) : 0, axe === 2 ? signe(coin, 2) : 0)
    }
  const reel = (i: number) => {
    const p = new THREE.Vector3().fromArray(s.position, i * 3).multiplyScalar(0.7)
    return p.addScaledVector(new THREE.Vector3().fromArray(s.normal, i * 3), 0.3)
  }
  const triangle = (a: number, b: number, c: number) => {
    const [A, B, C] = [reel(a), reel(b), reel(c)]
    const n = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A))
    if (n.dot(A.add(B).add(C)) > 0) s.index.push(a, b, c)
    else s.index.push(a, c, b)
  }
  const carre = (a: number, b: number, c: number, d: number) => {
    triangle(a, b, c)
    triangle(a, c, d)
  }
  for (let axe = 0; axe < 3; axe++) {
    const u = (axe + 1) % 3
    const v = (axe + 2) % 3
    for (const cote of [0, 1]) {
      const c = (cu: number, cv: number) => ((cote << axe) | (cu << u) | (cv << v)) * 3 + axe
      carre(c(0, 0), c(1, 0), c(1, 1), c(0, 1))
    }
    // arêtes parallèles à cet axe, entre les faces u et v
    for (const cu of [0, 1])
      for (const cv of [0, 1]) {
        const coin = (le: number) => ((le << axe) | (cu << u) | (cv << v)) * 3
        carre(coin(0) + u, coin(1) + u, coin(1) + v, coin(0) + v)
      }
  }
  for (let coin = 0; coin < 8; coin++) triangle(coin * 3, coin * 3 + 1, coin * 3 + 2)
  return assembler(s)
}

/** Boîte simple de demi-côté 1, sans dessous si demandé. */
export function boiteSimple() {
  const g = new THREE.BoxGeometry(2, 2, 2)
  g.deleteAttribute("uv")
  return g
}

/**
 * Plaque aux angles ronds (dessus, biseau, tranche, dessous). `position.xz` porte le signe du coin, `normal.xz` la
 * direction dans l'arrondi, `normal.y` vaut ±1 sur les faces planes.
 */
export function plaqueRonde(segments: number) {
  const s: Sommets = { position: [], normal: [], index: [] }
  const tour: [number, number, number, number][] = []
  const coins = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
  coins.forEach(([sx, sz], i) => {
    for (let k = 0; k <= segments; k++) {
      const a = (i + k / segments) * (Math.PI / 2)
      tour.push([sx, sz, Math.cos(a), Math.sin(a)])
    }
  })
  const n = tour.length
  const anneau = (y: number, ny: number) => {
    const debut = s.position.length / 3
    for (const [sx, sz, dx, dz] of tour) {
      s.position.push(sx, y, sz)
      s.normal.push(dx, ny, dz)
    }
    return debut
  }
  const dessus = anneau(1, 1)
  const biseau = anneau(0.5, 0)
  const pied = anneau(0, 0)
  const dessous = anneau(0, -1)
  s.position.push(0, 1, 0, 0, 0, 0)
  s.normal.push(0, 1, 0, 0, -1, 0)
  const centre = dessous + n
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    s.index.push(centre, dessus + j, dessus + i, centre + 1, dessous + i, dessous + j)
    s.index.push(dessus + i, dessus + j, biseau + i, biseau + i, dessus + j, biseau + j)
    s.index.push(biseau + i, biseau + j, pied + i, pied + i, biseau + j, pied + j)
  }
  return assembler(s)
}

/** Copie une géométrie de base et lui ajoute des attributs par instance. */
export function instancier(base: THREE.BufferGeometry, n: number, attributs: Record<string, [number[], number]>) {
  const g = new THREE.InstancedBufferGeometry()
  g.setIndex(base.index)
  for (const nom of Object.keys(base.attributes)) g.setAttribute(nom, base.attributes[nom])
  for (const [nom, [donnees, taille]] of Object.entries(attributs))
    g.setAttribute(nom, new THREE.InstancedBufferAttribute(new Float32Array(donnees), taille))
  g.instanceCount = n
  return g
}

export const instancierLot = (base: THREE.BufferGeometry, lot: Lot, plus = false) =>
  instancier(base, lot.n, {
    aCentre: [lot.centre, 4],
    aDemi: [lot.demi, 4],
    aTour: [lot.tour, 4],
    aTeinte: [lot.teinte, 4],
    ...(plus ? { aPlus: [lot.plus, 4] as [number[], number] } : {}),
  })

export function gelule(radiaux: number, anneaux: number) {
  const g = new THREE.CapsuleGeometry(0.042, 0.13, anneaux, radiaux, 1)
  g.translate(0, 0.107, 0)
  g.deleteAttribute("uv")
  return g
}

/** Un palmier d'une unité de haut : stipe légèrement courbé et palmes pliées. */
export function palmier(palmes: number, pas: number) {
  const s: Sommets = { position: [], normal: [], index: [] }
  const feuille: number[] = []
  const courbe = (t: number): [number, number] => [0.05 * t * t, t]
  const cotes = 6
  for (let i = 0; i <= 4; i++) {
    const t = i / 4
    const [cx, cy] = courbe(t)
    const r = 0.03 - 0.013 * t + (i === 0 ? 0.012 : 0)
    for (let k = 0; k < cotes; k++) {
      const a = (k / cotes) * Math.PI * 2
      s.position.push(cx + r * Math.cos(a), cy, r * Math.sin(a))
      s.normal.push(Math.cos(a), 0, Math.sin(a))
      feuille.push(0)
      if (i < 4) {
        const a0 = i * cotes + k
        const b0 = i * cotes + ((k + 1) % cotes)
        s.index.push(a0, a0 + cotes, b0, b0, a0 + cotes, b0 + cotes)
      }
    }
  }
  const [hx, hy] = courbe(1)
  for (let p = 0; p < palmes; p++) {
    const a = (p / palmes) * Math.PI * 2 + (p % 2) * 0.12
    const etage = p % 3
    const longueur = 0.5 + 0.06 * ((p * 7) % 3)
    const leve = [0.55, 0.28, 0.02][etage]
    const dir = [Math.cos(a), Math.sin(a)]
    const cote = [-dir[1], dir[0]]
    const debut = s.position.length / 3
    for (let i = 0; i <= pas; i++) {
      const t = i / pas
      const d = longueur * t * (1 - 0.12 * t)
      const y = hy + leve * longueur * t * 1.1 - longueur * 1.05 * t * t * (0.75 + 0.25 * etage)
      const large = 0.075 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.9)) ** 0.7 * (1 - 0.35 * t)
      for (const c of [-1, 0, 1]) {
        s.position.push(hx + dir[0] * d + cote[0] * large * c, y - Math.abs(c) * large * 0.55, dir[1] * d + cote[1] * large * c)
        s.normal.push(cote[0] * c * 0.6, 0.8, cote[1] * c * 0.6)
        feuille.push(0.2 + t)
      }
      if (i < pas) {
        const k = debut + i * 3
        s.index.push(k, k + 3, k + 1, k + 1, k + 3, k + 4, k + 1, k + 4, k + 2, k + 2, k + 4, k + 5)
      }
    }
  }
  const g = assembler(s)
  g.setAttribute("aFeuille", new THREE.Float32BufferAttribute(feuille, 1))
  return g
}

/** Carré −1 → 1, pour les halos. */
export function carre() {
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  return g
}

/** Ruban : x va de 0 à 1 le long, y vaut ±1 sur les bords. */
export function ruban(pas: number) {
  const p: number[] = []
  const index: number[] = []
  for (let i = 0; i <= pas; i++) {
    p.push(i / pas, -1, 0, i / pas, 1, 0)
    if (i < pas) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3))
  g.setIndex(index)
  return g
}

/** Cône ouvert : rayon 1 en x/z, y de 0 à 1. */
export function cone(cotes: number) {
  const p: number[] = []
  const index: number[] = []
  for (let i = 0; i <= cotes; i++) {
    const a = (i / cotes) * Math.PI * 2
    p.push(Math.cos(a), 0, Math.sin(a), Math.cos(a), 1, Math.sin(a))
    if (i < cotes) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3))
  g.setIndex(index)
  return g
}

/** Réunit des géométries libres en une seule, avec leur teinte et leur côté. */
export class Fusion {
  private position: number[] = []
  private normal: number[] = []
  private teinte: number[] = []
  private plus: number[] = []

  ajouter(g: THREE.BufferGeometry, o: { teinte: RVB; cote: number; zone?: number; emission?: number }) {
    const plat = g.index ? g.toNonIndexed() : g
    this.position.push(...(plat.attributes.position.array as Float32Array))
    this.normal.push(...(plat.attributes.normal.array as Float32Array))
    for (let i = 0; i < plat.attributes.position.count; i++) {
      this.teinte.push(...o.teinte, 0)
      this.plus.push(o.cote, o.zone ?? -1, o.emission ?? 0, 0)
    }
    if (plat !== g) plat.dispose()
    g.dispose()
  }

  finir() {
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3))
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.normal, 3))
    g.setAttribute("aTeinte", new THREE.Float32BufferAttribute(this.teinte, 4))
    g.setAttribute("aPlus", new THREE.Float32BufferAttribute(this.plus, 4))
    return g
  }
}

/** Portique plein percé d'une arche. `moitie` : −1 gauche, 1 droite, 0 entier. */
export function portique(l: number, h: number, ouverture: number, naissance: number, moitie: number, epaisseur: number, biseau: number) {
  const f = new THREE.Shape()
  const g = moitie === 1 ? 0 : -l
  const d = moitie === -1 ? 0 : l
  if (moitie === 0) {
    f.moveTo(g, 0)
    f.lineTo(-ouverture, 0)
    f.lineTo(-ouverture, naissance)
    f.absarc(0, naissance, ouverture, Math.PI, 0, true)
    f.lineTo(ouverture, 0)
    f.lineTo(d, 0)
    f.lineTo(d, h)
    f.lineTo(g, h)
  } else if (moitie === 1) {
    f.moveTo(ouverture, 0)
    f.lineTo(l, 0)
    f.lineTo(l, h)
    f.lineTo(0, h)
    f.lineTo(0, naissance + ouverture)
    f.absarc(0, naissance, ouverture, Math.PI / 2, 0, true)
  } else {
    f.moveTo(-ouverture, 0)
    f.lineTo(-ouverture, naissance)
    f.absarc(0, naissance, ouverture, Math.PI, Math.PI / 2, true)
    f.lineTo(0, h)
    f.lineTo(-l, h)
    f.lineTo(-l, 0)
  }
  const e = new THREE.ExtrudeGeometry(f, {
    depth: epaisseur, bevelEnabled: biseau > 0, bevelSize: biseau, bevelThickness: biseau, bevelSegments: 2, curveSegments: 20,
  })
  e.deleteAttribute("uv")
  return e
}

/** Anneau d'arche mince (coque de scène). */
export function arceau(rayon: number, jambe: number, epais: number, profondeur: number) {
  const f = new THREE.Shape()
  f.moveTo(-rayon, 0)
  f.lineTo(-rayon, jambe)
  f.absarc(0, jambe, rayon, Math.PI, 0, true)
  f.lineTo(rayon, 0)
  f.lineTo(rayon - epais, 0)
  f.lineTo(rayon - epais, jambe)
  f.absarc(0, jambe, rayon - epais, 0, Math.PI, false)
  f.lineTo(-rayon + epais, 0)
  const e = new THREE.ExtrudeGeometry(f, { depth: profondeur, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 22 })
  e.deleteAttribute("uv")
  return e
}
