import * as THREE from "three"

/** Contour fermé, axe y vers le haut. */
export type Contour = [number, number][]

/** Arche posée sur y = 0, ouverte vers le bas, de demi-largeur r et de hauteur h (points de gauche à droite). */
export function arcDePorte(r: number, h: number, pas = 48): Contour {
  const points: Contour = [[-r, 0]]
  for (let i = 0; i <= pas; i++) {
    const a = Math.PI - (Math.PI * i) / pas
    points.push([Math.cos(a) * r, h - r + Math.sin(a) * r])
  }
  points.push([r, 0])
  return points
}

/** Bloc percé d'une porte en arche qui descend jusqu'au sol. */
export function blocPorte(demiLargeur: number, hauteur: number, r: number, hArche: number, pas = 48): Contour {
  return [[-demiLargeur, 0], ...arcDePorte(r, hArche, pas), [demiLargeur, 0], [demiLargeur, hauteur], [-demiLargeur, hauteur]]
}

/** Rectangle aux coins arrondis, centré en (cx, cy). */
export function rectangleArrondi(l: number, h: number, r: number, cx = 0, cy = 0, pas = 16): Contour {
  const points: Contour = []
  const coins: [number, number, number][] = [
    [cx + l / 2 - r, cy - h / 2 + r, -Math.PI / 2],
    [cx + l / 2 - r, cy + h / 2 - r, 0],
    [cx - l / 2 + r, cy + h / 2 - r, Math.PI / 2],
    [cx - l / 2 + r, cy - h / 2 + r, Math.PI],
  ]
  for (const [x, y, a0] of coins)
    for (let i = 0; i <= pas; i++) {
      const a = a0 + ((Math.PI / 2) * i) / pas
      points.push([x + Math.cos(a) * r, y + Math.sin(a) * r])
    }
  return points
}

/** Lit un tracé SVG simple (M, H, V, L, C, Z en absolu) et le retourne en contours, y vers le haut. */
export function lireTrace(d: string, echelle = 1, pas = 18): Contour[] {
  const contours: Contour[] = []
  let courant: Contour = []
  let x = 0
  let y = 0
  for (const [, commande, reste] of d.matchAll(/([MHVLCZ])([^MHVLCZ]*)/g)) {
    const v = (reste.match(/-?\d*\.?\d+/g) ?? []).map(Number)
    if (commande === "M") {
      courant = []
      contours.push(courant)
      x = v[0]
      y = v[1]
      courant.push([x, y])
    } else if (commande === "H") {
      for (const n of v) courant.push([(x = n), y])
    } else if (commande === "V") {
      for (const n of v) courant.push([x, (y = n)])
    } else if (commande === "L") {
      for (let i = 0; i < v.length; i += 2) courant.push([(x = v[i]), (y = v[i + 1])])
    } else if (commande === "C") {
      for (let i = 0; i < v.length; i += 6) {
        const [x1, y1, x2, y2, x3, y3] = v.slice(i, i + 6)
        for (let k = 1; k <= pas; k++) {
          const t = k / pas
          const u = 1 - t
          courant.push([
            u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
            u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
          ])
        }
        x = x3
        y = y3
      }
    }
  }
  return contours.map((c) => nettoyer(c.map(([a, b]) => [a * echelle, -b * echelle])))
}

const aire = (c: Contour) => c.reduce((s, [x, y], i) => s + x * c[(i + 1) % c.length][1] - c[(i + 1) % c.length][0] * y, 0) / 2

/** Retire les points confondus et les points alignés, qui casseraient les normales. */
function nettoyer(c: Contour): Contour {
  const sansDoubles = c.filter(([x, y], i) => {
    const [a, b] = c[(i + c.length - 1) % c.length]
    return Math.hypot(x - a, y - b) > 1e-5
  })
  return sansDoubles.filter(([x, y], i) => {
    const n = sansDoubles.length
    const [ax, ay] = sansDoubles[(i + n - 1) % n]
    const [bx, by] = sansDoubles[(i + 1) % n]
    const produit = (x - ax) * (by - y) - (y - ay) * (bx - x)
    return Math.abs(produit) > 1e-9 * Math.hypot(x - ax, y - ay) * Math.hypot(bx - x, by - y)
  })
}

type OptionsVolume = { profondeur: number; biseau: number; segments?: number; seuil?: number; z?: number }

/**
 * Extrusion à biseau rond, avec des normales exactes : faces parfaitement planes, arêtes vives
 * séparées, courbes lisses. C'est ce qui fait que les bords accrochent la lumière proprement.
 * Le premier contour est l'extérieur, les suivants sont des trous. L'avant est à z = `z`.
 */
export function extruder(contours: Contour[], { profondeur, biseau, segments = 4, seuil = 30, z = 0 }: OptionsVolume) {
  const positions: number[] = []
  const normales: number[] = []
  const indices: number[] = []
  const cosSeuil = Math.cos((seuil * Math.PI) / 180)
  const interieurs: THREE.Vector2[][] = []

  // Un profil : (décalage vers l'intérieur, z, poids de la normale latérale, normale en z)
  const profil: [number, number, number, number][] = []
  for (let k = 0; k <= segments; k++) {
    const a = ((Math.PI / 2) * k) / segments
    profil.push([-biseau * (1 - Math.sin(a)), z - biseau * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)])
  }
  for (let k = segments; k >= 0; k--) {
    const a = ((Math.PI / 2) * k) / segments
    profil.push([-biseau * (1 - Math.sin(a)), z - profondeur + biseau * (1 - Math.cos(a)), Math.sin(a), -Math.cos(a)])
  }

  contours.forEach((brut, index) => {
    const propre = nettoyer(brut)
    const c = aire(propre) > 0 === (index === 0) ? propre : [...propre].reverse()
    const n = c.length
    const aretes = c.map(([x, y], i) => {
      const [bx, by] = c[(i + 1) % n]
      const l = Math.hypot(bx - x, by - y)
      return [(by - y) / l, -(bx - x) / l] as const
    })
    const onglets = c.map((_, i) => {
      const a = aretes[(i + n - 1) % n]
      const b = aretes[i]
      const cos = a[0] * b[0] + a[1] * b[1]
      const k = 1 / (1 + cos)
      const m = [(a[0] + b[0]) * k, (a[1] + b[1]) * k] as const
      const l = Math.hypot(m[0], m[1])
      return { m, lisse: cos > cosSeuil, moyenne: [m[0] / l, m[1] / l] as const }
    })
    interieurs.push(c.map(([x, y], i) => new THREE.Vector2(x - onglets[i].m[0] * biseau, y - onglets[i].m[1] * biseau)))

    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const base = positions.length / 3
      for (const s of [i, j]) {
        const nn = onglets[s].lisse ? onglets[s].moyenne : aretes[i]
        for (const [o, pz, lat, nz] of profil) {
          positions.push(c[s][0] + onglets[s].m[0] * o, c[s][1] + onglets[s].m[1] * o, pz)
          normales.push(nn[0] * lat, nn[1] * lat, nz)
        }
      }
      const r = profil.length
      for (let k = 0; k < r - 1; k++) {
        const a = base + k
        const b = base + k + 1
        const d = base + r + k
        const e = base + r + k + 1
        indices.push(a, b, d, b, e, d)
      }
    }
  })

  const [exterieur, ...trous] = interieurs
  const triangles = THREE.ShapeUtils.triangulateShape(exterieur, trous)
  const plats = interieurs.flat()
  for (const [pz, nz] of [
    [z, 1],
    [z - profondeur, -1],
  ]) {
    const base = positions.length / 3
    for (const p of plats) {
      positions.push(p.x, p.y, pz)
      normales.push(0, 0, nz)
    }
    for (const [a, b, c] of triangles) {
      if (nz > 0) indices.push(base + a, base + b, base + c)
      else indices.push(base + a, base + c, base + b)
    }
  }

  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normales, 3))
  g.setIndex(indices)
  return g
}

/** Pavé à arêtes arrondies, posé sur y = 0. */
export function pave(l: number, h: number, p: number, biseau: number, segments = 4) {
  const x = l / 2 - biseau
  const zz = p / 2 - biseau
  const boite = new THREE.BoxGeometry(1, 1, 1, segments * 2 + 1, segments * 2 + 1, segments * 2 + 1)
  const pos = boite.attributes.position as THREE.BufferAttribute
  const nor = boite.attributes.normal as THREE.BufferAttribute
  const v = new THREE.Vector3()
  const c = new THREE.Vector3()
  const demi = new THREE.Vector3(x, h / 2 - biseau, zz)
  const cran = 1 / (segments * 2 + 1)
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    // Le rang central porte la face plane, les autres se répartissent sur l'arrondi.
    const angle = (t: number) => (Math.abs(t) < cran * 0.51 ? 0 : (Math.sign(t) * ((Math.abs(t) - cran / 2) / (0.5 - cran / 2)) * Math.PI) / 4)
    c.set(Math.sign(v.x) * demi.x, Math.sign(v.y) * demi.y, Math.sign(v.z) * demi.z)
    const n = new THREE.Vector3().fromBufferAttribute(nor, i)
    const dir = new THREE.Vector3(
      Math.abs(n.x) > 0.5 ? Math.sign(n.x) : Math.tan(angle(v.x)),
      Math.abs(n.y) > 0.5 ? Math.sign(n.y) : Math.tan(angle(v.y)),
      Math.abs(n.z) > 0.5 ? Math.sign(n.z) : Math.tan(angle(v.z)),
    ).normalize()
    v.copy(c).addScaledVector(dir, biseau)
    pos.setXYZ(i, v.x, v.y + h / 2, v.z)
    nor.setXYZ(i, dir.x, dir.y, dir.z)
  }
  boite.deleteAttribute("uv")
  return boite
}
