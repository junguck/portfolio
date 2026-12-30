import { useEffect, useRef, useState, type RefObject } from "react"
import { getTier } from "../../lib/quality"
import type { Contenu, Creer } from "./moteur"

export type Etat = "attente" | "prete" | "fixe"

/** Monte la scène quand elle approche, la libère quand elle s'éloigne. Sans WebGL ou en mode calme : "fixe". */
export function useScene<T extends Contenu>(conteneur: RefObject<HTMLElement | null>, charger: () => Promise<Creer<T>>) {
  const scene = useRef<T | null>(null)
  const chargement = useRef(charger)
  const [etat, setEtat] = useState<Etat>(() => (getTier() === "static" ? "fixe" : "attente"))
  const fixe = etat === "fixe"

  useEffect(() => {
    const element = conteneur.current
    if (!element || fixe) return
    let arreter: (() => void) | null = null
    let proche = false
    const observateur = new IntersectionObserver(
      async ([entree]) => {
        proche = entree.isIntersecting
        if (!proche) {
          arreter?.()
          arreter = null
          scene.current = null
          setEtat((e) => (e === "fixe" ? e : "attente"))
          return
        }
        if (arreter) return
        try {
          const [{ demarrer }, creer] = await Promise.all([import("./moteur"), chargement.current()])
          if (!proche || arreter) return
          const monte = demarrer(creer, {
            conteneur: element,
            leger: getTier() !== "high",
            siPrete: () => setEtat("prete"),
            siEchec: () => setEtat("fixe"),
          })
          if (!monte) return
          scene.current = monte.contenu
          arreter = monte.arreter
        } catch (erreur) {
          if (import.meta.env.DEV) console.warn("Atelier :", erreur)
          setEtat("fixe")
        }
      },
      { rootMargin: "80% 0px" },
    )
    observateur.observe(element)
    return () => {
      proche = false
      observateur.disconnect()
      arreter?.()
      scene.current = null
    }
  }, [conteneur, fixe])

  return { scene, etat }
}
