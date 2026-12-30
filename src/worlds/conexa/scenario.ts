import type * as THREE from "three"
import { borner, melange, rampe } from "./outils"

/**
 * Le plan-séquence, en coordonnées d'orbite autour d'un point visé.
 * p, x, y, z visés, distance, azimut et élévation en degrés, part de mise en page « texte », ouverture verticale.
 */
const CLES = [
  // le survol, au crépuscule
  [-0.34, 0, 0.4, -7.5, 34, 0, 27, 0, 35],
  [-0.15, 0, 0.7, -5, 29, 0, 19, 0, 35],
  [0.0, 0, 1.1, -1.5, 23, 0, 12, 0, 35],
  // football
  [0.085, -5.1, 0.6, 11.6, 11.2, 24, 21, 1, 35],
  [0.14, -5.4, 0.5, 10.6, 9.6, 17, 19, 1, 35],
  // rencontres
  [0.185, -5.7, 0.3, 0.9, 9.4, 15, 43, 1, 35],
  [0.235, -5.7, 0.3, 1.1, 8.5, 8, 40, 1, 35],
  // talents
  [0.275, -5.8, 0.7, -11.0, 8.2, 22, 22, 1, 35],
  [0.32, -5.8, 0.75, -11.6, 6.9, 12, 17, 1, 35],
  // services
  [0.362, 4.5, 0.9, -7.9, 10.6, -24, 43, 1, 35],
  [0.408, 4.7, 0.9, -8.3, 9.0, -17, 38, 1, 35],
  // la boutique partenaire
  [0.446, 4.25, 0.6, -12.4, 5.4, -15, 13, 1, 35],
  [0.476, 4.2, 0.6, -12.4, 4.8, -10, 9, 1, 35],
  // le recul : tout tient sur un téléphone
  [0.56, 0.4, -0.5, 1.4, 71, -27, 40, 1, 35],
  [0.605, 0.4, -0.5, 1.2, 73, -21, 45, 1, 35],
  // le départ : dans l'axe de l'allée
  [0.69, 0, 1.15, 0, 15.5, 0, 4, 0, 35],
  [0.8, 0, 1.15, -3, 14, 0, 2.5, 0, 35],
  [1.0, 0, 1.15, -9, 13, 0, 2, 0, 35],
]

const N = CLES.length
const CANAUX = 8
const valeurs = CLES.map((c) => c.slice(1).map((v, i) => (i === 3 ? Math.log(v) : v)))
const temps = CLES.map((c) => c[0])

/** Pentes de Fritsch-Carlson : la courbe ne dépasse jamais ses clés, les temps d'arrêt restent des temps d'arrêt. */
const pentes = valeurs.map((_, i) =>
  Array.from({ length: CANAUX }, (_, k) => {
    if (i === 0 || i === N - 1) return 0
    const h0 = temps[i] - temps[i - 1]
    const h1 = temps[i + 1] - temps[i]
    const d0 = (valeurs[i][k] - valeurs[i - 1][k]) / h0
    const d1 = (valeurs[i + 1][k] - valeurs[i][k]) / h1
    if (d0 * d1 <= 0) return 0
    const w0 = 2 * h1 + h0
    const w1 = h1 + 2 * h0
    return (w0 + w1) / (w0 / d0 + w1 / d1)
  }),
)

export type Cadre = { x: number; y: number; z: number; distance: number; azimut: number; elevation: number; texte: number; fov: number }

const sortie = new Float64Array(CANAUX)

/** Cadre de la caméra pour une position de défilement. Écrit dans `c`, sans rien allouer. */
export function cadreA(p: number, c: Cadre) {
  let i = 0
  while (i < N - 2 && p > temps[i + 1]) i++
  const h = temps[i + 1] - temps[i]
  const t = borner((p - temps[i]) / h)
  const t2 = t * t
  const t3 = t2 * t
  for (let k = 0; k < CANAUX; k++)
    sortie[k] =
      (2 * t3 - 3 * t2 + 1) * valeurs[i][k] +
      (t3 - 2 * t2 + t) * h * pentes[i][k] +
      (-2 * t3 + 3 * t2) * valeurs[i + 1][k] +
      (t3 - t2) * h * pentes[i + 1][k]
  c.x = sortie[0]
  c.y = sortie[1]
  c.z = sortie[2]
  c.distance = Math.exp(sortie[3])
  c.azimut = (sortie[4] * Math.PI) / 180
  c.elevation = (sortie[5] * Math.PI) / 180
  c.texte = borner(sortie[6])
  c.fov = sortie[7]
}

/** Rapport largeur / hauteur de la fenêtre utile, celle que le texte laisse libre. */
const UTILE = 0.864
const LARGE = 0.54

/**
 * Décentrement, comme sur une chambre d'architecture : le sujet va à droite du texte (écran large) ou au-dessus
 * (téléphone) sans que la perspective change.
 */
export function cadrer(camera: THREE.PerspectiveCamera, l: number, h: number, texte: number, fov: number) {
  const aspect = l / h
  const cote = l >= 768
  const demi = Math.tan((fov * Math.PI) / 360)
  const fw = cote ? melange(1, LARGE, texte) : 1
  const fh = cote ? 1 : melange(1, LARGE, texte)
  const tan = Math.max(demi / fh, (demi * UTILE) / (fw * aspect))
  camera.fov = (Math.atan(tan) * 360) / Math.PI
  camera.view ??= { enabled: true, fullWidth: 1, fullHeight: 1, offsetX: 0, offsetY: 0, width: 1, height: 1 }
  camera.view.enabled = true
  camera.view.offsetX = cote ? -((1 - LARGE) / 2) * texte : 0
  camera.view.offsetY = cote ? 0 : ((1 - LARGE) / 2) * texte
  return tan
}

/** Début d'allumage de chaque usage : football, rencontres, talents, services, partenaires. */
export const DEBUT = [0.07, 0.165, 0.262, 0.345, 0.436] as const
const FIN = [0.155, 0.245, 0.33, 0.415, 0.5] as const

export type Etat = {
  crepuscule: number
  fenetres: number
  brume: number
  bord: number
  interface: number
  voile: number
  forces: number[]
  mats: [number, number, number, number]
  coeur: number
  rencontre: number
  passage: number
  arcs: number
  ballon: number
  rideau: number
  store: number
  rangs: number
  ouverture: number
  lueur: number
}

export const creerEtat = (): Etat => ({
  crepuscule: 1, fenetres: 0.4, brume: 0.01, bord: 0, interface: 0, voile: 0, forces: [0, 0, 0, 0, 0], mats: [0, 0, 0, 0],
  coeur: 0, rencontre: 0, passage: 0, arcs: 0, ballon: 0, rideau: 0, store: 0, rangs: 0, ouverture: 0, lueur: 0,
})

/** Un projecteur qui chauffe : deux hésitations puis la pleine lumière. */
const allumage = (p: number, debut: number) => {
  const t = borner((p - debut) / 0.016)
  if (t <= 0) return 0
  if (t < 0.18) return 0.5 * (t / 0.18)
  if (t < 0.34) return 0.14
  return melange(0.14, 1, rampe(t, 0.34, 1))
}

export function etatA(p: number, e: Etat) {
  const revelation = rampe(p, 0.485, 0.55)
  const depart = rampe(p, 0.63, 0.72)
  e.crepuscule = 1 - rampe(p, -0.16, 0.09)
  e.fenetres = melange(0.34, 0.62, rampe(p, -0.34, 0.08))
  e.brume = melange(melange(0.0045, 0.0105, e.crepuscule), 0.0002, revelation * (1 - depart))
  e.bord = revelation * (1 - rampe(p, 0.615, 0.655))
  e.interface = rampe(p, 0.52, 0.565) * (1 - rampe(p, 0.61, 0.64))
  e.voile = rampe(p, 0.02, 0.07) * (1 - rampe(p, 0.585, 0.635))
  for (let i = 0; i < 5; i++) {
    const repos = rampe(p, FIN[i], FIN[i] + 0.04) * (1 - rampe(p, 0.47, 0.54))
    e.forces[i] = rampe(p, DEBUT[i], DEBUT[i] + 0.024) * (1 - 0.45 * repos) * (1 - 0.8 * depart)
  }
  for (let i = 0; i < 4; i++) {
    const repos = rampe(p, FIN[0], FIN[0] + 0.04) * (1 - rampe(p, 0.47, 0.54))
    e.mats[i] = allumage(p, 0.06 + i * 0.0075) * (1 - 0.4 * repos) * (1 - 0.8 * depart)
  }
  e.coeur = rampe(p, 0.168, 0.226)
  e.rencontre = rampe(p, 0.221, 0.238)
  e.forces[1] *= 0.5 + 0.5 * e.rencontre
  e.passage = borner((p - 0.35) / 0.062) * 6.2 + rampe(p, 0.485, 0.56) * 13
  e.arcs = rampe(p, 0.345, 0.355) * (1 - 0.9 * rampe(p, 0.415, 0.436) * (1 - rampe(p, 0.478, 0.5))) * (1 - depart)
  e.ballon = borner((p - 0.082) / 0.072)
  e.rideau = rampe(p, 0.438, 0.464)
  e.store = rampe(p, 0.45, 0.474)
  e.rangs = rampe(p, 0.625, 0.715)
  e.ouverture = rampe(p, 0.655, 0.83) * 3.4 + rampe(p, 0.8, 1) * 1.4
  e.lueur = rampe(p, 0.635, 0.78)
}
