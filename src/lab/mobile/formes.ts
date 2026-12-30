import { Mesh } from "@babylonjs/core/Meshes/mesh"
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData"
import type { Scene } from "@babylonjs/core/scene"

type P2 = [number, number]
const N = 64

/** Contour d'une arche, du pied gauche au pied droit ; (0, 0) est le milieu du sommet. */
export function arche(largeur: number, hauteur: number): P2[] {
  const r = largeur / 2
  return Array.from({ length: N + 1 }, (_, i): P2 => {
    const t = i / N
    if (t < 0.25) return [-r, -hauteur + (hauteur - r) * (t / 0.25)]
    if (t > 0.75) return [r, -hauteur + (hauteur - r) * ((1 - t) / 0.25)]
    const a = Math.PI * (1 - (t - 0.25) / 0.5)
    return [Math.cos(a) * r, -r + Math.sin(a) * r]
  })
}

/** Rectangle dont les points font face, un à un, à ceux de l'arche creusée dedans. */
export function cadre(interieur: P2[], marge: number): P2[] {
  const xs = interieur.map((p) => p[0])
  const [g, d] = [Math.min(...xs) - marge, Math.max(...xs) + marge]
  const r = (d - g) / 2 - marge
  const coin = Math.atan2(r + marge, r + marge)
  return interieur.map(([x, y], i): P2 => {
    const t = i / N
    if (t <= 0.25) return [g, y]
    if (t >= 0.75) return [d, y]
    const a = Math.atan2(y + r, x)
    const proche = (Math.PI / 2 / N) * 1.01
    if (Math.abs(a - coin) < proche) return [d, marge]
    if (Math.abs(a - (Math.PI - coin)) < proche) return [g, marge]
    const k = Math.min((r + marge) / Math.max(Math.abs(Math.cos(a)), 1e-6), (r + marge) / Math.max(Math.sin(a), 1e-6))
    return [Math.cos(a) * k, -r + Math.sin(a) * k]
  })
}

export const disque = (r: number): P2[] =>
  Array.from({ length: N + 1 }, (_, i): P2 => [Math.sin((i / N) * Math.PI * 2) * r, -r + Math.cos((i / N) * Math.PI * 2) * r])

/** Tige légèrement arquée, comme chez Calder. */
export const tige = (gauche: number, droite: number, epais: number): P2[] =>
  Array.from({ length: N + 1 }, (_, i): P2 => {
    const x = -gauche + ((gauche + droite) * i) / N
    return [x, fleche(x) + epais]
  })
export const fleche = (x: number) => -0.11 * x * x

/** Donne de l'épaisseur à la bande comprise entre deux contours de même longueur. */
export function extruder(nom: string, dehors: P2[], dedans: P2[], epaisseur: number, scene: Scene) {
  const positions: number[] = []
  const indices: number[] = []
  const e = epaisseur / 2
  const bande = (a: P2[], za: number, b: P2[], zb: number) => {
    const base = positions.length / 3
    a.forEach((p, i) => positions.push(p[0], p[1], za, b[i][0], b[i][1], zb))
    for (let i = 0; i < a.length - 1; i++) {
      const k = base + i * 2
      indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    }
  }
  bande(dehors, -e, dedans, -e)
  bande(dedans, e, dehors, e)
  bande(dehors, e, dehors, -e)
  bande(dedans, -e, dedans, e)
  // Les deux pieds de la bande.
  const dernier = dehors.length - 1
  for (const i of [0, dernier]) bande([dehors[i], dedans[i]], -e, [dehors[i], dedans[i]], e)
  const normals: number[] = []
  VertexData.ComputeNormals(positions, indices, normals)
  const donnees = new VertexData()
  Object.assign(donnees, { positions, indices, normals })
  const mesh = new Mesh(nom, scene)
  donnees.applyToMesh(mesh)
  return mesh
}

export const centreDe = (contour: P2[], y: number): P2[] => contour.map((): P2 => [0, y])
