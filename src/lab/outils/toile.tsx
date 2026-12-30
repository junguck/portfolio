import { useEffect, useRef, useState } from "react"
import type { Experience, Monter, PropsExperience } from "./contrat"

/** Vie d'une expérience « à la main » : montage, pause, changement de lumière, taille, démontage. */
export function useToile<E extends Experience>(monter: Monter<E>, props: PropsExperience) {
  const { actif, calme, leger, nuit, pret } = props
  const hote = useRef<HTMLDivElement>(null)
  const experience = useRef<E | null>(null)
  const dernier = useRef({ actif, nuit, pret })
  const [echec, setEchec] = useState<Error | null>(null)

  useEffect(() => {
    dernier.current = { actif, nuit, pret }
  })

  useEffect(() => {
    const piece = hote.current
    if (!piece) return
    let demonte = false
    let largeur = piece.clientWidth
    let hauteur = piece.clientHeight
    const observateur = new ResizeObserver(() => {
      const l = piece.clientWidth
      const h = piece.clientHeight
      if (!l || !h || (l === largeur && h === hauteur)) return
      largeur = l
      hauteur = h
      experience.current?.redimensionner?.(l, h)
    })
    const lancer = async () => {
      const creee = await monter(piece, { calme, leger, nuit: dernier.current.nuit })
      if (demonte) return creee.detruire()
      experience.current = creee
      observateur.observe(piece)
      if (dernier.current.actif) creee.reprendre()
      dernier.current.pret()
    }
    lancer().catch((erreur: unknown) => {
      if (!demonte) setEchec(erreur instanceof Error ? erreur : new Error(String(erreur)))
    })
    return () => {
      demonte = true
      observateur.disconnect()
      experience.current?.detruire()
      experience.current = null
      piece.replaceChildren()
    }
  }, [monter, calme, leger])

  useEffect(() => {
    if (actif) experience.current?.reprendre()
    else experience.current?.suspendre()
  }, [actif])

  useEffect(() => {
    experience.current?.eclairer?.(nuit)
  }, [nuit])

  // Remonte l'erreur à la limite d'erreur de la pièce, qui affiche l'image de secours.
  if (echec) throw echec
  return { hote, experience }
}

type Action<E> = { nom: string; agir: (experience: E) => void }

/** Une scène à toucher et, si besoin, un ou deux boutons posés dessus. */
export function toile<E extends Experience>(monter: Monter<E>, consigne: string, actions: Action<E>[] = []) {
  return function Toile(props: PropsExperience) {
    const { hote, experience } = useToile(monter, props)
    return (
      <>
        <div ref={hote} className="labo-hote" tabIndex={0} role="application" aria-label={consigne} />
        {actions.length > 0 && (
          <div className="labo-actions">
            {actions.map((action) => (
              <button
                key={action.nom}
                type="button"
                className="bouton labo-bouton"
                onClick={() => experience.current && action.agir(experience.current)}
              >
                {action.nom}
              </button>
            ))}
          </div>
        )}
      </>
    )
  }
}
