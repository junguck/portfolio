import { lazy, type ComponentType, type LazyExoticComponent } from "react"
import type { MondeId } from "../data/projets"
import type { WorldProps } from "./types"

type Chargeur = () => Promise<{ default: ComponentType<WorldProps> }>

const chargeurs: Record<MondeId, Chargeur> = {
  essenza: () => import("./essenza"),
  libert: () => import("./libert"),
  jball: () => import("./jball"),
  nkaplingua: () => import("./nkaplingua"),
  conexa: () => import("./conexa"),
}

export const Monde = Object.fromEntries(
  Object.entries(chargeurs).map(([id, charger]) => [id, lazy(charger)]),
) as Record<MondeId, LazyExoticComponent<ComponentType<WorldProps>>>

/** Télécharge le code d'un monde en avance, sans l'afficher. */
export const precharger = (id: MondeId) => void chargeurs[id]()

/**
 * Mise en page du texte au-dessus de chaque monde (écran large).
 * `cote` : bord où se place le texte ; le monde garde ce côté calme entre 0,05 et 0,6.
 * `encre` : couleur du texte posé sur le monde.
 */
export const mise: Record<MondeId, { cote: "gauche" | "droite"; encre: string; voile: string }> = {
  essenza: { cote: "gauche", encre: "#241503", voile: "#F6D04A" },
  libert: { cote: "droite", encre: "#FFFFFF", voile: "#1D33D1" },
  jball: { cote: "gauche", encre: "#FFFFFF", voile: "#07251C" },
  nkaplingua: { cote: "droite", encre: "#FFFFFF", voile: "#0B2A26" },
  conexa: { cote: "gauche", encre: "#FFFFFF", voile: "#07070A" },
}
