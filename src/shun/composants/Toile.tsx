import { useEffect, useRef } from "react"
import { allerA, avancer, demarrerDefilement } from "../defilement"
import type { Moteur, NomTableau } from "../moteur"
import type { Palier } from "../moteur/types"
import { creerParcours } from "../parcours"

/** Les scènes préparées pendant que le visiteur lit le premier écran. */
const SUITE: NomTableau[] = ["lettres", "nuit", "cadran", "bulle"]

/** Le canvas unique de la page. Le moteur 3D se charge après l'affichage du premier écran. */
export default function Toile({ palier, onEchec }: { palier: Palier; onEchec: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const toile = canvas.current!
    const racine = toile.closest<HTMLElement>("[data-shun]")!
    const arreter = demarrerDefilement()
    const parcours = creerParcours(racine)
    let moteur: Moteur | null = null
    let vivant = true
    let trame = 0

    const boucle = (ms: number) => {
      trame = requestAnimationFrame(boucle)
      avancer(ms)
      moteur?.dessiner(ms, parcours.lire(window.scrollY))
    }
    parcours.lire(window.scrollY)
    trame = requestAnimationFrame(boucle)

    // Liens internes : `#realisations` ou `data-vers="lettres:0.24"` visent un moment précis de la 3D.
    const surClic = (e: MouseEvent) => {
      const lien = (e.target as Element).closest<HTMLElement>("a[href^='#'], [data-vers]")
      if (!lien) return
      const vers = lien.dataset.vers
      const cible = lien.getAttribute("href")
      let y: number
      if (vers) {
        const [nom, p] = vers.split(":")
        y = parcours.position(nom as NomTableau, Number(p))
      } else {
        const el = cible && document.querySelector(cible)
        if (!el) return
        y = el.getBoundingClientRect().top + window.scrollY
      }
      e.preventDefault()
      allerA(y, Math.min(3.4, 1.2 + Math.abs(y - window.scrollY) / 4000))
      if (cible) history.replaceState(null, "", cible)
    }
    // Au clavier, on amène la page là où l'élément visé est visible.
    const surFocus = (e: FocusEvent) => {
      const y = parcours.positionDe(e.target as Element)
      if (y !== null && (e.target as Element).matches(":focus-visible")) allerA(y, 0.9)
    }
    racine.addEventListener("click", surClic)
    racine.addEventListener("focusin", surFocus)

    import("../moteur")
      .then(async ({ creerMoteur }) => {
        const m = await creerMoteur(toile, palier)
        if (!vivant) return m.liberer()
        moteur = m
        racine.dataset.pret = "oui"
        if (import.meta.env.DEV) Object.assign(window, { __shun: { moteur: m, parcours } })
        for (const nom of SUITE) {
          await new Promise((r) => setTimeout(r, 250))
          if (!vivant) return
          await m.preparer(nom)
        }
      })
      .catch((e) => {
        console.warn("3D indisponible, affiches fixes à la place", e)
        if (vivant && !moteur) onEchec()
      })

    return () => {
      vivant = false
      cancelAnimationFrame(trame)
      racine.removeEventListener("click", surClic)
      racine.removeEventListener("focusin", surFocus)
      delete racine.dataset.pret
      arreter()
      parcours.liberer()
      moteur?.liberer()
    }
  }, [palier, onEchec])

  return (
    <>
      {/* La porte, dessinée en CSS, le temps que la 3D démarre */}
      <div className="attente" aria-hidden="true">
        <div />
      </div>
      <canvas ref={canvas} data-toile className="toile" aria-hidden="true" />
    </>
  )
}
