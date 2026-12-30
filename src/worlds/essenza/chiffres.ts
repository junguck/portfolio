import * as THREE from "three"
import { glyphes, HAUTEUR_GLYPHE } from "./glyphes"

/** Les heures de la campagne, en deux rangées comme sur les affiches. */
const BLOCS = [
  ["06", "45"],
  ["14", "02"],
  ["20", "27"],
  ["23", "59"],
]

const HAUTEUR = 2
const INTERLIGNE = 2.17
const RELIEF = 0.15

/** Découpe un tracé SVG (M, L, Q, Z) en contours de points. */
function contours(d: string, segments: number) {
  const liste: THREE.Vector2[][] = []
  let points: THREE.Vector2[] = []
  for (const [, commande, suite] of d.matchAll(/([MLQZ])([^MLQZ]*)/g)) {
    const n = (suite.match(/-?\d+/g) ?? []).map(Number)
    if (commande === "M") {
      points = [new THREE.Vector2(n[0], n[1])]
      liste.push(points)
    } else if (commande === "L") {
      points.push(new THREE.Vector2(n[0], n[1]))
    } else if (commande === "Q") {
      const a = points[points.length - 1]
      for (let i = 1; i <= segments; i++) {
        const t = i / segments
        const u = 1 - t
        points.push(
          new THREE.Vector2(u * u * a.x + 2 * u * t * n[0] + t * t * n[2], u * u * a.y + 2 * u * t * n[1] + t * t * n[3]),
        )
      }
    }
  }
  for (const c of liste) while (c.length > 1 && c[0].distanceToSquared(c[c.length - 1]) < 1) c.pop()
  return liste
}

const contient = (c: THREE.Vector2[], p: THREE.Vector2) => {
  let dedans = false
  for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
    if (c[i].y > p.y !== c[j].y > p.y && p.x < ((c[j].x - c[i].x) * (p.y - c[i].y)) / (c[j].y - c[i].y) + c[i].x) {
      dedans = !dedans
    }
  }
  return dedans
}

/** Tous les chiffres dans une seule géométrie : faces avant et tranches, avec le numéro du bloc en attribut. */
export function geometrieChiffres(segments: number) {
  const positions: number[] = []
  const normales: number[] = []
  const blocs: number[] = []
  const k = HAUTEUR / HAUTEUR_GLYPHE
  let bloc = 0

  const sommet = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
    positions.push(x, y, z)
    normales.push(nx, ny, nz)
    blocs.push(bloc)
  }

  const poser = (caractere: string, ox: number, oy: number) => {
    const formes = contours(glyphes[caractere].d, segments).map((c) =>
      c.map((p) => new THREE.Vector2(p.x * k + ox, p.y * k + oy)),
    )
    const pleins = formes.filter((c) => THREE.ShapeUtils.area(c) < 0)
    const vides = formes.filter((c) => THREE.ShapeUtils.area(c) >= 0)
    for (const plein of pleins) {
      const trous = vides.filter((v) => contient(plein, v[0]))
      const tous = [plein, ...trous].flat()
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(plein, trous)) {
        const [p, q, r] = [tous[a], tous[b], tous[c]]
        const direct = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0
        for (const s of direct ? [p, q, r] : [p, r, q]) sommet(s.x, s.y, RELIEF, 0, 0, 1)
      }
    }
    for (const c of formes) {
      for (let i = 0; i < c.length; i++) {
        const a = c[i]
        const b = c[(i + 1) % c.length]
        const l = a.distanceTo(b)
        if (l < 1e-6) continue
        const nx = -(b.y - a.y) / l
        const ny = (b.x - a.x) / l
        sommet(a.x, a.y, 0, nx, ny, 0)
        sommet(a.x, a.y, RELIEF, nx, ny, 0)
        sommet(b.x, b.y, 0, nx, ny, 0)
        sommet(a.x, a.y, RELIEF, nx, ny, 0)
        sommet(b.x, b.y, RELIEF, nx, ny, 0)
        sommet(b.x, b.y, 0, nx, ny, 0)
      }
    }
  }

  for (const rangees of BLOCS) {
    rangees.forEach((rangee, r) => {
      const largeur = [...rangee].reduce((s, c) => s + glyphes[c].l * k, 0)
      let x = -largeur / 2
      const y = (r === 0 ? 0.5 : -0.5) * INTERLIGNE - HAUTEUR / 2
      for (const c of rangee) {
        poser(c, x, y)
        x += glyphes[c].l * k
      }
    })
    bloc++
  }

  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normales, 3))
  g.setAttribute("bloc", new THREE.Float32BufferAttribute(blocs, 1))
  return g
}
