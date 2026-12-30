import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"

/** Papier découpé : formes teintées dans la masse, tranche crème. */
const CREME = new THREE.Color("#fbf3e4")
const L = 1.27

export type Piece = [THREE.Shape, string]

export function decouper(pieces: Piece[], epaisseur = 0.02) {
  const morceaux = pieces.map(([forme, couleur], rang) => {
    const g = new THREE.ExtrudeGeometry(forme, { depth: epaisseur, bevelEnabled: false, curveSegments: 14 })
    g.translate(0, 0, rang * 0.0015)
    const teinte = new THREE.Color(couleur)
    const n = g.attributes.normal
    const couleurs = new Float32Array(n.count * 3)
    for (let i = 0; i < n.count; i++) (Math.abs(n.getZ(i)) > 0.5 ? teinte : CREME).toArray(couleurs, i * 3)
    g.setAttribute("color", new THREE.BufferAttribute(couleurs, 3))
    return g
  })
  const tout = mergeGeometries(morceaux)
  morceaux.forEach((m) => m.dispose())
  return tout
}

const forme = (points: [number, number][]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))

export const disque = (x: number, y: number, r: number) => {
  const s = new THREE.Shape()
  s.absarc(x, y, r, 0, Math.PI * 2, false)
  return s
}

export const rect = (x: number, y: number, l: number, h: number) =>
  forme([[x, y], [x + l, y], [x + l, y + h], [x, y + h]])

/** Ligne de collines, du bord gauche au bord droit. */
export function colline(base: number, amplitude: number, frequence: number, phase: number) {
  const points: [number, number][] = [[L, -0.02], [-L, -0.02]]
  for (let i = 0; i <= 60; i++) {
    const x = -L + (i / 60) * 2 * L
    points.push([x, base + amplitude * (Math.sin(x * frequence + phase) + 0.35 * Math.sin(x * frequence * 2.3 + phase * 1.7))])
  }
  return forme(points)
}

export const montagne = (x: number, l: number, h: number) =>
  forme([[x - l, -0.02], [x + l, -0.02], [x + l * 0.42, h * 0.55], [x + l * 0.28, h * 0.62], [x, h], [x - l * 0.2, h * 0.76], [x - l * 0.36, h * 0.68]])

function lobe(x: number, y: number, longueur: number, largeur: number, angle: number) {
  const s = new THREE.Shape()
  const p = (a: number, b: number): [number, number] => [x + a * Math.cos(angle) - b * Math.sin(angle), y + a * Math.sin(angle) + b * Math.cos(angle)]
  s.moveTo(...p(0, 0))
  s.quadraticCurveTo(...p(longueur * 0.62, -largeur), ...p(longueur, 0))
  s.quadraticCurveTo(...p(longueur * 0.62, largeur), ...p(0, 0))
  return s
}

/** Plant de manioc : tige et feuilles palmées. */
export function manioc(x: number, h: number, vert: string, tige: string, penche = 0): Piece[] {
  const pieces: Piece[] = [[forme([[x - 0.014, 0], [x + 0.014, 0], [x + penche + 0.008, h], [x + penche - 0.008, h]]), tige]]
  const palme = (cx: number, cy: number, taille: number, dir: number) => {
    for (let i = -3; i <= 3; i++) pieces.push([lobe(cx, cy, taille * (1 - Math.abs(i) * 0.13), taille * 0.15, dir + i * 0.52), vert])
  }
  palme(x + penche, h, h * 0.32, Math.PI / 2)
  palme(x + penche * 0.7 - h * 0.17, h * 0.74, h * 0.25, Math.PI * 0.82)
  palme(x + penche * 0.7 + h * 0.18, h * 0.66, h * 0.25, Math.PI * 0.16)
  return pieces
}

/** Pied d'arachide : petites feuilles rondes par paires. */
export function arachide(x: number, h: number, vert: string): Piece[] {
  const pieces: Piece[] = []
  for (const [dx, k] of [[-0.12, 0.8], [0, 1], [0.12, 0.76]] as const) {
    const hx = h * k
    pieces.push([forme([[x - 0.006, 0], [x + 0.006, 0], [x + dx + 0.004, hx], [x + dx - 0.004, hx]]), vert])
    for (const t of [0.5, 0.78, 1]) for (const cote of [0.35, 2.8]) pieces.push([lobe(x + dx * t, hx * t, h * 0.32, h * 0.14, cote), vert])
  }
  return pieces
}

export function maison(x: number, l: number, h: number, mur: string, toit: string, ouverture: string): Piece[] {
  return [
    [rect(x, 0, l, h), mur],
    [forme([[x - 0.05, h], [x + l + 0.05, h], [x + l - 0.06, h + 0.2], [x + 0.06, h + 0.2]]), toit],
    [rect(x + l * 0.36, 0, l * 0.26, h * 0.62), ouverture],
  ]
}

/** Étal de marché, toile rayée. */
export function etal(x: number, l: number, h: number, a: string, b: string, bois: string): Piece[] {
  const pieces: Piece[] = [
    [rect(x, 0, 0.025, h), bois],
    [rect(x + l - 0.025, 0, 0.025, h), bois],
    [rect(x - 0.03, h * 0.38, l + 0.06, 0.05), bois],
  ]
  const n = 6
  const pas = (l + 0.12) / n
  for (let i = 0; i < n; i++) {
    const x0 = x - 0.06 + i * pas
    const s = new THREE.Shape()
    s.moveTo(x0 + (n / 2 - i) * 0.018, h + 0.17)
    s.lineTo(x0 + pas + (n / 2 - i - 1) * 0.018, h + 0.17)
    s.lineTo(x0 + pas, h)
    s.absarc(x0 + pas / 2, h, pas / 2, 0, Math.PI, true)
    pieces.push([s, i % 2 ? b : a])
  }
  for (let i = 0; i < 7; i++) pieces.push([disque(x + 0.06 + (i * (l - 0.12)) / 6, h * 0.38 + 0.08 + (i % 2) * 0.012, 0.045), i % 3 ? "#e9a23b" : "#c95b2a"])
  return pieces
}

/** Drone vu de face. */
export function drone(x: number, y: number, k: number, couleur: string): Piece[] {
  return [
    [rect(x - 0.09 * k, y, 0.18 * k, 0.07 * k), couleur],
    [rect(x - 0.24 * k, y + 0.05 * k, 0.48 * k, 0.022 * k), couleur],
    [rect(x - 0.34 * k, y + 0.085 * k, 0.2 * k, 0.012 * k), couleur],
    [rect(x + 0.14 * k, y + 0.085 * k, 0.2 * k, 0.012 * k), couleur],
    [disque(x, y - 0.02 * k, 0.035 * k), couleur],
  ]
}

export const nuage = (x: number, y: number, k: number, couleur: string): Piece[] => [
  [disque(x, y, 0.11 * k), couleur], [disque(x + 0.14 * k, y + 0.04 * k, 0.14 * k), couleur], [disque(x + 0.3 * k, y, 0.1 * k), couleur],
  [rect(x - 0.02 * k, y - 0.1 * k, 0.34 * k, 0.1 * k), couleur],
]

/** Rideau plissé ouvert, d'un côté. */
export function rideau(cote: 1 | -1, couleur: string): Piece[] {
  const pieces: Piece[] = []
  for (let i = 0; i < 6; i++) {
    const x = cote * (L - 0.1 - i * 0.1)
    const s = new THREE.Shape()
    s.moveTo(x - 0.07, 0)
    s.lineTo(x + 0.07, 0)
    s.quadraticCurveTo(x + 0.09 + cote * 0.02, 1.4, x + 0.05 - cote * i * 0.03, 2.95)
    s.lineTo(x - 0.05 - cote * i * 0.03, 2.95)
    s.quadraticCurveTo(x - 0.05, 1.4, x - 0.07, 0)
    pieces.push([s, i % 2 ? couleur : `#${new THREE.Color(couleur).multiplyScalar(0.62).getHexString()}`])
  }
  return pieces
}

export type Couche = { pieces: Piece[]; z: number }
export type Decor = { haut: string; bas: string; sol: string; couches: Couche[] }

const champs = (z: number, y: number, vert: string, n: number, h: number): Couche => ({
  z,
  pieces: [[colline(y, 0.015, 2, z * 9), vert] as Piece, ...Array.from({ length: n }, (_, i) => arachide(-1.05 + (i * 2.1) / (n - 1), y + h, vert)).flat()],
})

export const decors: Record<string, Decor> = {
  maya: {
    haut: "#F7A51F", bas: "#FFE08A", sol: "#C96A1B",
    couches: [
      { z: -1.5, pieces: [[disque(0.28, 1.72, 0.52), "#FFF0B8"]] },
      { z: -1.25, pieces: [[colline(0.95, 0.12, 2.2, 0.4), "#F08A24"]] },
      { z: -0.95, pieces: [[colline(0.66, 0.08, 3, 2), "#D9651B"], ...maison(-0.95, 0.52, 0.98, "#FBE3B0", "#8E3B1E", "#7A3015")] },
      { z: -0.62, pieces: [...etal(0.12, 0.92, 0.92, "#C4341F", "#FFF1D2", "#6B3216")] },
      { z: -0.3, pieces: [...manioc(-0.72, 1.35, "#5E7F22", "#6B3A17", -0.06), ...manioc(0.86, 0.95, "#7A9A2B", "#6B3A17", 0.05)] },
    ],
  },
  kevin: {
    haut: "#1C8FB8", bas: "#BDEBEF", sol: "#C98A3C",
    couches: [
      { z: -1.5, pieces: [[disque(-0.3, 2.0, 0.34), "#FFB52E"], ...nuage(0.25, 2.32, 1, "#F4FBFA")] },
      { z: -1.25, pieces: [[montagne(-0.42, 0.95, 1.75), "#F4FBFA"], [montagne(0.62, 0.9, 1.4), "#D5EEF0"]] },
      { z: -0.95, pieces: [[colline(0.72, 0.1, 2.4, 1), "#3FA58E"]] },
      { z: -0.62, pieces: [[colline(0.45, 0.06, 3.2, 3), "#2A7F6B"], ...maison(0.42, 0.44, 0.86, "#FBE6C4", "#C8452A", "#8F3320")] },
      champs(-0.3, 0.16, "#8DB33A", 6, 0.3),
    ],
  },
  papa: {
    haut: "#9CC23F", bas: "#F2F3B4", sol: "#8A5A2B",
    couches: [
      { z: -1.5, pieces: [[disque(0.36, 1.95, 0.42), "#FFFBE0"]] },
      { z: -1.25, pieces: [[colline(1.05, 0.14, 1.9, 2.2), "#7FA52F"]] },
      { z: -0.95, pieces: [...manioc(-0.85, 1.75, "#5B8428", "#7A5426"), ...manioc(-0.1, 1.95, "#5B8428", "#7A5426"), ...manioc(0.7, 1.8, "#5B8428", "#7A5426")] },
      { z: -0.62, pieces: [[colline(0.26, 0.03, 4, 1), "#6B4520"], ...manioc(-0.5, 1.4, "#3F6A20", "#5E3D1B", -0.04), ...manioc(0.42, 1.45, "#3F6A20", "#5E3D1B", 0.05)] },
      { z: -0.3, pieces: [[colline(0.12, 0.02, 5, 0), "#55351A"], ...manioc(-0.86, 1.15, "#2C5219", "#472D14", -0.05), ...manioc(0.88, 1.05, "#2C5219", "#472D14", 0.05)] },
    ],
  },
  maman: {
    haut: "#E2553A", bas: "#FFD2A1", sol: "#9C4A26",
    couches: [
      { z: -1.5, pieces: [[disque(0, 1.5, 0.72), "#FFE9C4"]] },
      { z: -1.25, pieces: [[colline(0.95, 0.1, 2.6, 5), "#F0835A"], ...drone(0.52, 2.12, 0.75, "#6B2418")] },
      champs(-0.95, 0.56, "#A8622B", 7, 0.24),
      champs(-0.62, 0.34, "#7E7A24", 6, 0.32),
      champs(-0.3, 0.12, "#4F6B1E", 5, 0.42),
    ],
  },
  voleur: {
    haut: "#0E2547", bas: "#4F86B8", sol: "#1B3557",
    couches: [
      { z: -1.5, pieces: [[disque(0.34, 2.02, 0.36), "#F6EFD6"], ...nuage(-0.62, 2.2, 0.9, "#24456F")] },
      { z: -1.25, pieces: [[colline(1.0, 0.1, 2.4, 1), "#2E5D8F"]] },
      { z: -0.95, pieces: [...maison(-1.1, 0.62, 1.2, "#1F4470", "#122C4C", "#FFC65A"), ...maison(0.38, 0.6, 1.05, "#1F4470", "#122C4C", "#122C4C")] },
      { z: -0.62, pieces: [...etal(-0.98, 0.8, 0.86, "#16304F", "#2B5280", "#0C1D33")] },
      { z: -0.3, pieces: [...manioc(0.92, 1.3, "#0C1D33", "#0C1D33", 0.06), ...manioc(-0.98, 0.85, "#0C1D33", "#0C1D33", -0.05)] },
    ],
  },
  duo: {
    haut: "#F2B62B", bas: "#FFF1B0", sol: "#B06A24",
    couches: [
      { z: -1.5, pieces: Array.from({ length: 16 }, (_, i): Piece => { const a = (i * Math.PI) / 8; const p = (b: number): [number, number] => { const r = Math.min(1.26 / Math.max(0.01, Math.abs(Math.cos(b))), (Math.sin(b) > 0 ? 2.05 : 1.04) / Math.max(0.01, Math.abs(Math.sin(b)))); return [r * Math.cos(b), 1.05 + r * Math.sin(b)] }; return [forme([[0, 1.05], p(a - 0.1), p(a + 0.1)]), "#FFD95E"] }) },
      { z: -1.1, pieces: [[disque(0, 1.05, 0.82), "#FFF8DC"]] },
      { z: -0.75, pieces: [...rideau(-1, "#C22A1E"), ...rideau(1, "#C22A1E")] },
      { z: -0.4, pieces: Array.from({ length: 7 }, (_, i): Piece => [disque(-1.08 + i * 0.36, 2.86, 0.24), i % 2 ? "#D8392B" : "#A81F16"]) },
    ],
  },
}
