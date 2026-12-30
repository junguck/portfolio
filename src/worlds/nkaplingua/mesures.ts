/** Mesures communes au calcul et aux shaders. Le pas d'un fil vaut 1/18 d'unité. */
export const PAR_BANDE = 12
export const FILS = 144
/** Rangs de fond unis et de galons, au-dessus et au-dessous des douze bandes. */
export const MARGE = 24
export const RANGS = 192
/** Largeur du motif, en fils : un téléphone et les signes qui l'entourent. */
export const PERIODE = 144
export const PAS = 1 / 18
export const BANDE = 2 / 3
export const DEMI_HAUTEUR = (RANGS * PAS) / 2

/** Le téléphone brodé, en fils : demi-largeur, demi-hauteur, rayon des coins. */
export const TELEPHONE = { l: 39, h: 82, r: 13 }

export const bandeY = (rang: number) => (5.5 - rang) * BANDE
export const borner = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
/** Progression adoucie entre a et b. */
export const etape = (a: number, b: number, v: number) => {
  const t = borner((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const lineaire = (a: number, b: number, v: number) => borner((v - a) / (b - a))
export const melange = (a: number, b: number, t: number) => a + (b - a) * t
