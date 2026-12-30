import type { Bande } from "./bande"
import type { Casse } from "./physique"

/** La casse retenue : la 8 touche une bande, file entre la 7 et la 2, et tombe seule dans la poche d'or. */
export const CASSE: Casse = { graine: 142350556, x0: -2.81, visee: 0.793, vitesse: 350, jeu: 0.0017 }

type Cle = readonly number[]

/** Interpolation monotone par morceaux (Fritsch-Carlson) : pas de dépassement, pas d'à-coup. */
export function courbe(cles: readonly Cle[], p: number, k: number) {
  const n = cles.length
  if (p <= cles[0][0]) return cles[0][k]
  if (p >= cles[n - 1][0]) return cles[n - 1][k]
  let i = 0
  while (p > cles[i + 1][0]) i++
  const pente = (a: number) => (cles[a + 1][k] - cles[a][k]) / (cles[a + 1][0] - cles[a][0])
  const tangente = (a: number) => {
    if (a === 0) return pente(0)
    if (a === n - 1) return pente(n - 2)
    const g = pente(a - 1)
    const d = pente(a)
    return g * d <= 0 ? 0 : (2 * g * d) / (g + d)
  }
  const h = cles[i + 1][0] - cles[i][0]
  const u = (p - cles[i][0]) / h
  const u2 = u * u
  const u3 = u2 * u
  return (
    (2 * u3 - 3 * u2 + 1) * cles[i][k] +
    (u3 - 2 * u2 + u) * h * tangente(i) +
    (3 * u2 - 2 * u3) * cles[i + 1][k] +
    (u3 - u2) * h * tangente(i + 1)
  )
}

/** Défilement → instant de la bande. La 8 a sa propre horloge après son dernier voisin : elle tombe au ralenti. */
export function horloges(b: Bande) {
  const { impact, bande8, chute, haie, fin } = b
  const debut: Cle[] = [
    [-0.34, 0],
    [0.02, 0],
    [0.13, impact],
    [0.165, impact + 0.014],
    [0.24, impact + 0.085],
    [0.33, bande8 - 0.01],
    [0.42, 0.78],
    [0.5, 1.2],
  ]
  return {
    toutes: [...debut, [0.55, haie], [0.61, haie + 0.55], [0.68, haie + 1.2], [0.75, haie + 1.85], [1, fin]] as Cle[],
    huit: [...debut, [0.555, chute - 0.09], [0.585, chute + 0.012], [0.625, chute + 0.11], [0.655, chute + 0.3]] as Cle[],
  }
}

/** p, caméra xyz, cible xyz, cadrage xy, champ, suivi de la 8, mise au point (distance). */
export const PLANS_LARGE: Cle[] = [
  [-0.34, 0, 1.45, 19.5, 0, 1.0, 6.9, 0, 0, 34, 0, 11.5],
  [-0.02, 0, 1.75, 15.6, 0, 1.0, 6.9, 0, 0, 34, 0, 7.7],
  [0.06, -0.8, 2.5, 21.6, 0, 1.1, 6.0, 0.46, -0.06, 34, 0, 13.6],
  [0.13, -1.4, 3.1, 22.6, 0, 1.1, 5.5, 0.45, -0.12, 35, 0, 14.6],
  [0.24, -1.8, 3.3, 24.4, 0, 1.0, 6.0, 0.34, -0.14, 37, 0.4, 10],
  [0.33, -1.6, 3.9, 27.4, 2, 0.8, 9, 0.34, -0.24, 38, 0.75, 8.5],
  [0.42, 2.6, 3.4, 20.4, 8, 0.8, 4, 0.34, -0.2, 37, 0.85, 10],
  [0.5, 9.2, 4.3, 3.2, 18, 0.6, -14, 0.34, -0.16, 36, 0.8, 11],
  [0.565, 12.6, 4.4, -9.6, 22.8, 0.3, -21.6, 0.38, -0.1, 34, 0, 16],
  [0.62, 13.6, 5.0, -11.4, 23.4, -0.2, -22.0, 0.34, -0.05, 32, 0, 14.5],
  [0.67, 8, 3.4, -5, 14, 1.2, -34, 0.12, 0, 34, 0, 22],
  [0.75, 0, 2.3, -0.5, 0, 1.9, -66, 0, 0, 36, 0, 24],
  [1, 0, 2.0, -7, 0, 1.7, -66, 0, 0, 38, 0, 26],
]

export const PLANS_HAUT: Cle[] = [
  [-0.34, 0, 1.5, 21, 0, 1.0, 6.9, 0, 0, 46, 0, 14],
  [-0.02, 0, 2.0, 18.5, 0, 1.0, 6.9, 0, 0, 48, 0, 11],
  [0.06, 0, 2.8, 22.6, 0, 1.1, 6.4, 0, 0.44, 48, 0, 15.6],
  [0.13, -0.4, 3.2, 23, 0, 1.1, 5.6, 0, 0.4, 50, 0, 15.6],
  [0.24, -0.6, 3.2, 23.4, 1, 1.0, 6.0, 0, 0.4, 52, 0.3, 12],
  [0.33, 0.6, 3.6, 25.6, 3, 0.8, 8, 0, 0.3, 52, 0.75, 9],
  [0.42, 3.6, 3.4, 21, 8, 0.8, 4, 0, 0.32, 50, 0.9, 10],
  [0.5, 9.4, 4.4, 3.4, 18, 0.6, -14, 0, 0.36, 48, 0.85, 10],
  [0.565, 12.8, 4.6, -9.6, 22.8, 0.3, -21.6, 0, 0.42, 46, 0, 16],
  [0.62, 13.8, 5.2, -11.4, 23.4, -0.2, -22.0, 0, 0.4, 44, 0, 14.5],
  [0.67, 8, 3.4, -5, 14, 1.2, -34, 0, 0.1, 48, 0, 22],
  [0.75, 0, 2.4, 1, 0, 1.9, -66, 0, 0, 52, 0, 24],
  [1, 0, 2.1, -6, 0, 1.7, -66, 0, 0, 54, 0, 26],
]

/** p, lampe derrière nous, lampe du triangle, lampes de l'allée, lampes de la salle, porte, calme, lueur de la poche. */
export const LUMIERES: Cle[] = [
  [-0.34, 4, 14, 11, 6, 0, 0, 0.25],
  [0, 4, 14, 11, 6, 0, 0, 0.25],
  [0.06, 5, 14, 11, 6, 0, 1, 0.3],
  [0.3, 7, 14, 11, 6, 0, 1, 0.4],
  [0.5, 6, 14, 11, 6, 0, 1, 0.8],
  [0.565, 5, 16, 13, 6, 0, 1, 1],
  [0.61, 4, 14, 12, 5, 0, 0.9, 1.6],
  [0.67, 1.5, 4, 3, 2, 0.6, 0.3, 0.6],
  [0.75, 0.3, 0.5, 0.3, 0.1, 1.1, 0, 0.1],
  [1, 0.2, 0.25, 0.4, 0.2, 1.3, 0, 0],
]
