import { mondes, type MondeId } from "../data/projets"

export type EtapeId = "accueil" | MondeId | "shun"

/** Le passage : l'accueil, cinq mondes, puis la porte de Shun. Longueurs en hauteurs d'écran. */
export const etapes: { id: EtapeId; longueur: number }[] = [
  { id: "accueil", longueur: 1.8 },
  ...mondes.map((id) => ({ id, longueur: 2.5 })),
  { id: "shun" as const, longueur: 1.1 },
]

const total = etapes.reduce((somme, e) => somme + e.longueur, 0)

/** Hauteur de la section, en hauteurs d'écran (la dernière reste collée le temps de sa longueur). */
export const HAUTEUR = total + 1

/** Convertit un défilement (en hauteurs d'écran) en position : partie entière = étape, décimale = avancée. */
export function positionDepuis(ecrans: number) {
  let reste = Math.max(0, ecrans)
  for (let i = 0; i < etapes.length; i++) {
    if (reste < etapes[i].longueur) return i + reste / etapes[i].longueur
    reste -= etapes[i].longueur
  }
  return etapes.length - 1e-4
}

/** L'inverse : où défiler (en hauteurs d'écran) pour atteindre une étape. */
export function ecransVers(index: number, avancee = 0) {
  let somme = 0
  for (let i = 0; i < index; i++) somme += etapes[i].longueur
  return somme + etapes[index].longueur * avancee
}
