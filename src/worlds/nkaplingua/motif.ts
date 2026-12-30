import { MARGE, PAR_BANDE, PERIODE, RANGS } from "./mesures.ts"

/**
 * Le motif : un signe géométrique par langue, tissé dans la couleur de sa voix.
 * Dessin original, dans l'esprit des étoffes des Grassfields (ndop indigo, toghu noir brodé).
 * x : colonne comptée depuis l'axe de symétrie ; l : rang 0 → 10 dans la bande ; v : distance au milieu.
 */
type Signe = (x: number, l: number, v: number) => boolean

const reste = (a: number, n: number) => ((a % n) + n) % n
const ecart = (x: number, p: number) => Math.abs(reste(x + p / 2, p) - p / 2)
const barres = [1, 0.62, 0.3, 0.55, 0.85, 0.5, 0.22]

const signes: Signe[] = [
  // ligne brisée
  (x, l) => Math.abs(l - 1.2 - ecart(x, 18)) < 1.9,
  // dents
  (x, l) => l > ecart(x, 12) * 1.9 - 0.8,
  // losanges emboîtés
  (x, _, v) => {
    const d = ecart(x, 18) + v * 1.35
    return (d < 8.6 && d > 5.2) || d < 2.1
  },
  // sabliers
  (x, _, v) => {
    const u = ecart(x + 9, 18)
    return v >= u * 0.72 - 0.4 && u < 7.5
  },
  // cercles
  (x, _, v) => {
    const r = Math.hypot(ecart(x, 18), v * 1.12)
    return (r < 6.6 && r > 3.7) || r < 1.6
  },
  // yeux
  (x, _, v) => {
    const u = ecart(x, 18)
    return Math.abs(u - (5 - v) * 1.55) < 1.35 || (u < 1.6 && v < 2)
  },
  // chevrons, tournés vers l'axe
  (x, _, v) => reste(Math.abs(x) - v + 60, 9) < 4.6,
  // gradins percés d'une porte
  (x, l) => {
    const u = ecart(x, 24)
    const etage = Math.floor((10 - l) / 2.2)
    return u < 11 - etage * 2.3 && !(u < 3 && l > 6)
  },
  // carrés emboîtés
  (x, _, v) => {
    const d = Math.max(ecart(x, 18) * 0.72, v)
    return (d < 5.4 && d > 3.4) || d < 1.5
  },
  // damier
  (x, l) => reste(Math.floor((x + 1.5) / 3) + Math.floor((l + 1) / 3), 2) === 0,
  // barres
  (x, _, v) => {
    const u = Math.abs(x) + 1
    return reste(u, 3) < 2 && v < 0.8 + 4.6 * barres[reste(Math.floor(u / 3), 7)]
  },
  // croix
  (x, _, v) => {
    const u = ecart(x, 12)
    return (u < 1.6 && v < 5) || (v < 1.6 && u < 4.8)
  },
]

/** Une période du tissu. R : fil de couleur dessus ; G : broderie or ; B : broderie crème. */
export function dessinerMotif() {
  const pixels = new Uint8Array(PERIODE * RANGS * 4)
  for (let rang = 0; rang < RANGS; rang++) {
    for (let colonne = 0; colonne < PERIODE; colonne++) {
      const o = (rang * PERIODE + colonne) * 4
      pixels[o + 3] = 255
      // axe de symétrie : le milieu entre deux téléphones
      const x = Math.floor(reste(colonne + PERIODE / 2, PERIODE) - PERIODE / 2 + 0.5)
      const ligne = rang - MARGE
      const bande = Math.floor(ligne / PAR_BANDE)
      if (bande >= 0 && bande < signes.length) {
        const l = reste(ligne, PAR_BANDE)
        if (l < 11 && signes[bande](x, l, Math.abs(l - 5))) pixels[o] = 255
        continue
      }
      const m = ligne < 0 ? MARGE - 1 - rang : rang - (RANGS - MARGE)
      if (m === 2 || m === 3 || m === 16) pixels[o + 1] = 255
      else if (m >= 6 && m < 14 && ecart(x, 12) + (m - 6) * 0.75 < 6) pixels[o + 2] = 255
    }
  }
  return pixels
}
