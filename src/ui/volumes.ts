import * as THREE from "three"
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { GLYPHS } from "./glyphs"

/** 100 unités de dessin = 1 unité de scène. L'axe y est retourné : la ligne de base est à y = 0. */
const U = 0.01

/** Lit un tracé SVG absolu composé de M, H, V, L, C et Z, et renvoie ses contours. */
function lireTrace(d: string) {
  const contours: THREE.Path[] = []
  const jetons = d.match(/[MHVLCZ]|-?\d*\.?\d+/g) ?? []
  let i = 0
  let x = 0
  let y = 0
  let commande = ""
  let chemin = new THREE.Path()
  const nombre = () => Number(jetons[i++])
  while (i < jetons.length) {
    if (/[MHVLCZ]/.test(jetons[i])) commande = jetons[i++]
    if (commande === "Z") {
      chemin.closePath()
      contours.push(chemin)
      chemin = new THREE.Path()
      continue
    }
    if (commande === "M") {
      x = nombre()
      y = nombre()
      chemin.moveTo(x * U, -y * U)
      commande = "L"
    } else if (commande === "H") {
      x = nombre()
      chemin.lineTo(x * U, -y * U)
    } else if (commande === "V") {
      y = nombre()
      chemin.lineTo(x * U, -y * U)
    } else if (commande === "L") {
      x = nombre()
      y = nombre()
      chemin.lineTo(x * U, -y * U)
    } else {
      const [a, b, c, e] = [nombre(), nombre(), nombre(), nombre()]
      x = nombre()
      y = nombre()
      chemin.bezierCurveTo(a * U, -b * U, c * U, -e * U, x * U, -y * U)
    }
  }
  return contours
}

function contient(contour: THREE.Vector2[], p: THREE.Vector2) {
  let dedans = false
  for (let i = 0, j = contour.length - 1; i < contour.length; j = i++) {
    const a = contour[i]
    const b = contour[j]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) dedans = !dedans
  }
  return dedans
}

/** Formes pleines d'un tracé, contreformes comprises (règle pair-impair). */
export function formes(d: string, finesse = 20): THREE.Shape[] {
  const contours = lireTrace(d).map((c) => c.getPoints(finesse))
  const pleins: { forme: THREE.Shape; points: THREE.Vector2[] }[] = []
  for (const points of contours) {
    const parent = pleins.find((p) => contient(p.points, points[0].clone().add(new THREE.Vector2(1e-3, 1e-3))))
    if (parent) parent.forme.holes.push(new THREE.Path(points))
    else pleins.push({ forme: new THREE.Shape(points), points })
  }
  return pleins.map((p) => p.forme)
}

type Options = { profondeur?: number; biseau?: number; finesse?: number; segments?: number }

/** Extrusion biseautée, centrée en profondeur, avec des arrondis lisses. */
export function extruder(d: string, { profondeur = 1, biseau = 0.035, finesse = 20, segments = 3 }: Options = {}) {
  const brute = new THREE.ExtrudeGeometry(formes(d, finesse), {
    depth: profondeur - 2 * biseau,
    bevelEnabled: biseau > 0,
    bevelThickness: biseau,
    bevelSize: biseau,
    bevelOffset: -biseau,
    bevelSegments: segments,
    curveSegments: finesse,
  })
  brute.translate(0, 0, -profondeur / 2 + biseau)
  const lisse = toCreasedNormals(brute, 0.6)
  if (lisse !== brute) brute.dispose()
  return lisse
}

/** Une lettre du mot, posée sur la ligne de base, origine au bord gauche. */
export const lettre = (caractere: string, options?: Options) => extruder(GLYPHS[caractere].d, options)

/** Arche de la porte Shun : 3 × 5,2, centrée en x, posée sur y = 0. */
export function formeArche(largeur = 3, hauteur = 5.2, segments = 48) {
  const r = largeur / 2
  const s = new THREE.Shape()
  s.moveTo(-r, 0)
  s.lineTo(-r, hauteur - r)
  s.absarc(0, hauteur - r, r, Math.PI, 0, true)
  s.lineTo(r, 0)
  s.closePath()
  return new THREE.Shape(s.getPoints(segments))
}

/** Le bloc carré du symbole, percé de l'arche : 7 × 7. */
export function blocPorte(profondeur = 1.4, biseau = 0.04) {
  // L'arche touche le sol : le contour du bloc la suit au lieu d'y percer un trou.
  const points = formeArche().getPoints()
  const arche = points.slice(0, points.findIndex((v) => v.x > 1.49 && v.y < 0.01) + 1)
  const contour = [
    new THREE.Vector2(-3.5, 0),
    ...arche,
    new THREE.Vector2(3.5, 0),
    new THREE.Vector2(3.5, 7),
    new THREE.Vector2(-3.5, 7),
  ]
  const s = new THREE.Shape(contour)
  const g = new THREE.ExtrudeGeometry(s, {
    depth: profondeur - 2 * biseau,
    bevelEnabled: true,
    bevelThickness: biseau,
    bevelSize: biseau,
    bevelOffset: -biseau,
    bevelSegments: 3,
    curveSegments: 40,
  })
  g.translate(0, 0, -profondeur / 2 + biseau)
  const lisse = toCreasedNormals(g, 0.6)
  if (lisse !== g) g.dispose()
  return lisse
}
