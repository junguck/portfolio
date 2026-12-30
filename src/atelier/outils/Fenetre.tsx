import { useEffect, useRef, type ReactNode } from "react"
import { figer } from "../../lib/defilement"

type Props = {
  ouverte: boolean
  fermer: () => void
  nom: string
  className?: string
  children: ReactNode
  /** Flèches gauche et droite du clavier. */
  tourner?: (sens: 1 | -1) => void
}

/** Fenêtre native : focus gardé dedans, Échap pour fermer, page figée derrière. */
export default function Fenetre({ ouverte, fermer, nom, className = "", children, tourner }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialogue = ref.current
    if (!dialogue || !ouverte) return
    dialogue.showModal()
    figer(true)
    // La molette ne doit pas faire défiler la page derrière.
    const retenir = (e: Event) => {
      const zone = e.target instanceof Element ? e.target.closest("[data-defile]") : null
      if (!zone) e.preventDefault()
    }
    dialogue.addEventListener("wheel", retenir, { passive: false })
    dialogue.addEventListener("touchmove", retenir, { passive: false })
    return () => {
      dialogue.removeEventListener("wheel", retenir)
      dialogue.removeEventListener("touchmove", retenir)
      dialogue.close()
      figer(false)
    }
  }, [ouverte])

  return (
    <dialog
      ref={ref}
      aria-label={nom}
      className={`at-fenetre ${className}`}
      data-lenis-prevent
      onCancel={(e) => {
        e.preventDefault()
        fermer()
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") tourner?.(1)
        if (e.key === "ArrowLeft") tourner?.(-1)
      }}
    >
      {ouverte && children}
    </dialog>
  )
}
