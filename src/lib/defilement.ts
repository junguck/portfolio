import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import Lenis from "lenis"

gsap.registerPlugin(ScrollTrigger)

let lenis: Lenis | null = null

export const calme = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** Défilement doux, synchronisé avec GSAP. Renvoie de quoi tout arrêter. */
export function demarrerDefilement() {
  if (calme()) return () => {}
  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1, anchors: false })
  lenis.on("scroll", ScrollTrigger.update)
  const battre = (temps: number) => lenis?.raf(temps * 1000)
  gsap.ticker.add(battre)
  gsap.ticker.lagSmoothing(0)
  return () => {
    gsap.ticker.remove(battre)
    lenis?.destroy()
    lenis = null
  }
}

/** Va jusqu'à un élément (#id) ou une hauteur de page. */
export function allerA(cible: string | number, options: { duree?: number; immediat?: boolean } = {}) {
  const y =
    typeof cible === "number"
      ? cible
      : (document.querySelector(cible)?.getBoundingClientRect().top ?? 0) + window.scrollY
  if (lenis && !options.immediat) {
    const distance = Math.abs(y - window.scrollY) / window.innerHeight
    lenis.scrollTo(y, { duration: options.duree ?? Math.min(2.6, 0.9 + distance * 0.12), force: true })
  } else window.scrollTo({ top: y, behavior: "auto" })
}

/** Bloque la page derrière une fenêtre ouverte. */
export function figer(oui: boolean) {
  if (oui) lenis?.stop()
  else lenis?.start()
}
