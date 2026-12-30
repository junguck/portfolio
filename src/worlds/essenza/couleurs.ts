import * as THREE from "three"

const SEUIL = 0.76
const D = 1 - SEUIL

/**
 * Inverse du tone mapping « Neutral » du moteur : donne la lumière à écrire dans la scène
 * pour que l'écran affiche exactement la couleur demandée (celle des affiches).
 */
export function lumiere(hex: string): THREE.Color {
  const c = new THREE.Color(hex)
  let v = [c.r, c.g, c.b]
  const sommet = Math.min(Math.max(...v), 0.985)
  if (sommet >= SEUIL) {
    const avant = (D * D) / (1 - sommet) - D + SEUIL
    const g = 1 - 1 / (0.15 * (avant - sommet) + 1)
    v = v.map((x) => (Math.max(0, x - sommet * g) / (1 - g)) * (avant / sommet))
  }
  const bas = Math.min(...v)
  const decalage = bas >= 0.04 ? 0.04 : Math.sqrt(bas / 6.25) - bas
  return new THREE.Color(v[0] + decalage, v[1] + decalage, v[2] + decalage)
}

export type Heure = {
  /** Mur : couleur au centre, puis au bord */
  centre: THREE.Color
  bord: THREE.Color
  chiffre: THREE.Color
  /** Lumière que laisse passer le liquide, sur l'épaisseur du flacon */
  liquide: THREE.Color
  /** Lumière renvoyée par la masse du liquide */
  diffus: THREE.Color
  /** Laque du bouchon et des aiguilles */
  laque: THREE.Color
  aiguille: THREE.Color
  metal: THREE.Color
}

const brut = (r: number, v: number, b: number) => new THREE.Color(r, v, b)

/** Les quatre heures de la campagne, dans l'ordre de la journée. */
export const heures: Heure[] = [
  {
    // 06:45, hespéridé
    centre: lumiere("#F0F2CE"),
    bord: lumiere("#DDE795"),
    chiffre: lumiere("#4F5B10"),
    liquide: brut(0.66, 0.82, 0.12),
    diffus: brut(0.09, 0.12, 0.004),
    laque: lumiere("#23270F"),
    aiguille: lumiere("#1C2410"),
    metal: brut(0.92, 0.86, 0.5),
  },
  {
    // 14:02, rose
    centre: lumiere("#F6DCD8"),
    bord: lumiere("#EFBAB6"),
    chiffre: lumiere("#8B1020"),
    liquide: brut(0.72, 0.055, 0.1),
    diffus: brut(0.16, 0.012, 0.022),
    laque: lumiere("#2B1615"),
    aiguille: lumiere("#1F1011"),
    metal: brut(0.95, 0.66, 0.54),
  },
  {
    // 20:27, or
    centre: lumiere("#F5E174"),
    bord: lumiere("#F2BB22"),
    chiffre: lumiere("#3E1A0D"),
    liquide: brut(0.94, 0.5, 0.04),
    diffus: brut(0.14, 0.055, 0.002),
    laque: lumiere("#26120A"),
    aiguille: lumiere("#35140A"),
    metal: brut(1, 0.74, 0.3),
  },
  {
    // 23:59, ambre
    centre: lumiere("#8C4C18"),
    bord: lumiere("#45250C"),
    chiffre: lumiere("#F5D37A"),
    liquide: brut(0.98, 0.5, 0.1),
    diffus: brut(0.12, 0.034, 0.004),
    laque: lumiere("#150804"),
    aiguille: lumiere("#EBC988"),
    metal: brut(1, 0.7, 0.36),
  },
]

/** Lumière de la porte, du cœur vers le bord (affiches Shun). */
export const braise = {
  coeur: brut(1.12, 0.66, 0.3),
  clair: brut(1.02, 0.27, 0.06),
  // Au plus près de #FF5114 une fois passé au tone mapping : plus fort, il virerait au rose.
  vif: brut(1, 0.11, 0.02),
  sombre: lumiere("#B32700"),
}
