import { useSyncExternalStore } from "react"

export type Lumiere = "jour" | "nuit"

const abonnes = new Set<() => void>()

export const lumiere = (): Lumiere => (document.documentElement.dataset.lumiere === "nuit" ? "nuit" : "jour")

export function changerLumiere(valeur: Lumiere) {
  document.documentElement.dataset.lumiere = valeur
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", valeur === "nuit" ? "#0c0c0d" : "#ecebe9")
  try {
    localStorage.setItem("lumiere", valeur)
  } catch {
    // Stockage refusé : le choix dure le temps de la visite.
  }
  abonnes.forEach((f) => f())
}

export function useLumiere() {
  return useSyncExternalStore(
    (f) => {
      abonnes.add(f)
      return () => abonnes.delete(f)
    },
    lumiere,
    () => "jour" as Lumiere,
  )
}
