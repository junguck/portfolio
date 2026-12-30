/**
 * Compose des étoffes originales sur la trame du tissu : une case = un croisement de fils.
 * Vocabulaire repris des Grassfields : bandes cousues, lignes piquées, losanges, spirales, triangles et damiers
 * du ndop ; contours parallèles de couleurs vives sur velours noir du toghu. L'arche, elle, vient du logo Shun.
 */
export type Etoffe = {
  largeur: number
  hauteur: number
  /** Indice de couleur de chaque case, ligne par ligne. */
  cases: Uint8Array
  couleurs: [number, number, number][]
}

type Hasard = () => number
/** Couleur au point (a, b) d'un motif de demi-taille r ; -1 en dehors de sa silhouette. */
type Motif = (a: number, b: number, r: number) => number

function hasard(graine: number): Hasard {
  let s = graine >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const piocher = <T,>(h: Hasard, liste: readonly T[]) => liste[Math.floor(h() * liste.length)]

const rvb = (h: string): [number, number, number] => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
]

/** Pour chaque famille : le fond, les fils, et des suites de couleurs pour les contours emboîtés. */
const FAMILLES = {
  ndop: {
    couleurs: ["#141c52", "#efe8d8", "#31459c", "#a9b8e6"],
    suites: [[1, 0], [1, 0, 2, 0], [1, 0, 0, 3, 0], [1, 2], [1, 0, 0]],
  },
  toghu: {
    couleurs: ["#131013", "#ff5114", "#f6b62c", "#f4ecdf", "#c4200f"],
    suites: [[1, 0, 2, 0], [2, 1, 4, 0], [3, 0, 1, 0, 2, 0], [1, 2, 3, 0], [2, 0, 4, 0]],
  },
  porte: {
    couleurs: ["#ff5114", "#141012", "#ffe3c4", "#c43200"],
    suites: [[1, 0], [1, 2, 1, 0], [2, 0, 1, 0], [1, 0, 0, 2]],
  },
}
const TOUR = ["ndop", "toghu", "porte", "ndop", "toghu"] as const

function vocabulaire(h: Hasard, suite: number[], pique: boolean) {
  const trait = h() < 0.6 ? 2 : 3
  /** Contours emboîtés ; en version piquée, la ligne s'interrompt comme une couture. */
  const contour = (profondeur: number, long: number) => {
    const c = suite[Math.floor(profondeur / trait) % suite.length]
    return pique && c !== 0 && Math.floor(Math.abs(long)) % 4 === 3 ? 0 : c
  }
  const plein = suite[0]

  const losange: Motif = (a, b, r) => {
    const d = Math.abs(a) + Math.abs(b)
    return d > r ? -1 : contour(r - d, a)
  }
  const carre: Motif = (a, b, r) => {
    const x = Math.abs(a)
    const y = Math.abs(b)
    const d = Math.max(x, y)
    return d > r - 1 ? -1 : contour(r - 1 - d, x > y ? b : a)
  }
  const arche: Motif = (a, b, r) => {
    const haut = -r * 0.12
    const rayon = r * 0.82
    const d = b < haut ? Math.hypot(a, b - haut) : Math.abs(a)
    return b > r - 1 || d > rayon ? -1 : contour(rayon - d, b < haut ? Math.atan2(a, b - haut) * d : b)
  }
  const etoile: Motif = (a, b, r) => {
    const x = Math.abs(a)
    const y = Math.abs(b)
    const d = Math.min(Math.max(x, y) * 1.32, (x + y) * 0.94)
    return d > r - 1 ? -1 : contour(r - 1 - d, a + b)
  }
  const croix: Motif = (a, b, r) => {
    const x = Math.abs(a)
    const y = Math.abs(b)
    const branche = Math.min(x, y)
    if (Math.max(x, y) > r - 1 || branche > r * 0.36) return -1
    return contour(r * 0.36 - branche, Math.max(x, y))
  }
  const spirale: Motif = (a, b, r) => {
    const x = Math.abs(a)
    const y = Math.abs(b)
    const d = Math.max(x, y)
    if (d > r - 1) return -1
    const quart = x > y ? (a > 0 ? 0 : 2) : b > 0 ? 1 : 3
    return Math.floor(d / trait + quart / 2) % 2 === 0 ? plein : 0
  }
  const volute: Motif = (a, b, r) => {
    const d = Math.hypot(a, b)
    if (d > r - 1) return -1
    if (d > r - 1 - trait) return plein
    return Math.floor(d / trait + Math.atan2(b, a) / Math.PI + 1) % 2 === 0 ? plein : 0
  }
  const sablier: Motif = (a, b, r) => {
    const x = Math.abs(a)
    const y = Math.abs(b)
    if (Math.max(x, y) > r - 1) return -1
    return x < y ? contour(y - x, x) : 0
  }
  const pas = trait + 2
  const triangles: Motif = (a, b, r) => {
    if (Math.max(Math.abs(a), Math.abs(b)) > r - 1) return -1
    const v = ((Math.floor(b) % pas) + pas) % pas
    return (Math.floor(Math.abs(a)) % pas) + v < pas - 0.5 ? plein : 0
  }
  const damier: Motif = (a, b, r) => {
    const x = Math.abs(a)
    const y = Math.abs(b)
    if (Math.max(x, y) > r - 1) return -1
    return (Math.floor(x / trait) + Math.floor(y / trait)) % 2 === 0 ? plein : 0
  }
  return { losange, carre, arche, spirale, volute, etoile, croix, sablier, triangles, damier }
}

/**
 * La même graine et le même centre redonnent toujours la même étoffe.
 * Tout est symétrique autour du point touché (cx, cy).
 */
export function composer(graine: number, largeur: number, hauteur: number, cx: number, cy: number): Etoffe {
  const h = hasard(graine * 7919 + 13)
  const genre = TOUR[graine % TOUR.length]
  const { couleurs, suites } = FAMILLES[genre]
  const pique = genre === "ndop" && h() < 0.6
  const suiteA = piocher(h, suites)
  const suiteB = piocher(h, suites)
  const A = vocabulaire(h, suiteA, false)
  const B = vocabulaire(h, suiteB, pique)

  const grand = A[piocher(h, ["losange", "carre", "arche", "spirale", "volute", "etoile", "croix"] as const)]
  const second = B[piocher(h, ["losange", "etoile", "carre", "sablier", "triangles", "damier", "croix"] as const)]
  const tiers = B[piocher(h, ["sablier", "triangles", "damier", "losange", "volute"] as const)]
  const coeur = A[piocher(h, ["losange", "etoile", "arche", "volute", "carre", "spirale"] as const)]

  const T = 2 * (10 + Math.floor(h() * 6))
  const frise = 8 + 2 * Math.floor(h() * 3)
  const disposition = piocher(h, ["bandes", "semis", "cadres"] as const)
  const rayonCoeur = Math.round(T * (1.15 + h() * 0.55))
  const cases = new Uint8Array(largeur * hauteur)

  /** Bande étroite, bordée de coutures piquées. */
  const styleFrise = Math.floor(h() * 3)
  const bande = (travers: number, long: number) => {
    if (travers < 1 || travers >= frise - 1) return long % 5 < 3 ? 1 : 0
    const t = travers - 1
    const e = frise - 2
    if (styleFrise === 0) return (long % e) + t < e ? suiteB[0] : 0
    if (styleFrise === 1) return Math.floor((Math.abs((long % (e * 2)) - e) + t) / 2) % 2 === 0 ? suiteA[0] : 0
    return (Math.floor(t / 2) + Math.floor(long / 2)) % 2 === 0 ? suiteA[0] : 0
  }

  const semis = (x: number, y: number) => {
    const i = Math.floor((x + T / 2) / T)
    const j = Math.floor((y + T / 2) / T)
    const a = x - i * T + 0.5
    const b = y - j * T + 0.5
    const v = ((i + j) % 2 === 0 ? grand : second)(a, b, T / 2)
    if (v >= 0) return v
    // Aux coins, un petit losange relie les motifs entre eux.
    return Math.abs(Math.abs(a) - T / 2) + Math.abs(Math.abs(b) - T / 2) < 3 ? 1 : 0
  }

  for (let j = 0; j < hauteur; j++) {
    for (let i = 0; i < largeur; i++) {
      const x = Math.abs(i - cx)
      const y = Math.abs(j - cy)
      const a0 = i - cx + 0.5
      const b0 = j - cy + 0.5
      const auCoeur = coeur(a0, b0, rayonCoeur)
      let v = 0
      if (auCoeur >= 0) v = auCoeur
      else if (coeur(a0 * 0.88, b0 * 0.88, rayonCoeur) < 0) {
        if (disposition === "semis") v = semis(x, y)
        else if (disposition === "bandes") {
          const cycle = T + frise
          const n = Math.floor((x + T / 2) / cycle)
          const local = x + T / 2 - n * cycle
          if (local >= T) v = bande(local - T, y)
          else {
            const rang = Math.floor((y + T / 2) / T)
            const b = (j < cy ? -1 : 1) * (y - rang * T) + 0.5
            v = Math.max(0, [grand, second, tiers][(n + rang) % 3](local - T / 2 + 0.5, b, T / 2))
          }
        } else {
          const d = Math.max(x * 0.92, y)
          const local = d % (T + frise)
          v = local >= T ? bande(Math.floor(local - T), x > y ? y : x) : semis(x, y)
        }
      }
      cases[j * largeur + i] = v
    }
  }
  return { largeur, hauteur, cases, couleurs: couleurs.map(rvb) }
}
