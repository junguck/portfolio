import * as Dialog from "@radix-ui/react-dialog"
import { useRef, useState } from "react"
import Picture from "../../ui/Picture"
import { AFFICHES, CAMPAGNE_ESSENZA } from "../contenu"
import { suspendre } from "../defilement"

const TOUTES = [...AFFICHES, ...CAMPAGNE_ESSENZA]

/** Le mur d'affiches : les vraies, en grand. Celles qui vivent sur la page proposent d'y entrer. */
export default function Affiches({ fixe }: { fixe: boolean }) {
  const [ouverte, setOuverte] = useState<number | null>(null)
  const origine = useRef<HTMLButtonElement | null>(null)
  const affiche = ouverte === null ? null : TOUTES[ouverte]
  const choisir = (i: number | null) => {
    setOuverte(i)
    suspendre(i !== null)
  }
  const tourner = (pas: number) => setOuverte((i) => (i === null ? i : (i + pas + TOUTES.length) % TOUTES.length))

  const vignette = (a: (typeof TOUTES)[number], i: number, sizes: string) => (
    <li key={a.id}>
      <button type="button" className="affiche" onClick={(e) => {
          origine.current = e.currentTarget
          choisir(i)
        }} aria-label={`Voir l’affiche : ${a.titre}`}>
        <Picture id={a.id} alt="" sizes={sizes} />
      </button>
    </li>
  )

  return (
    <section id="affiches" className="mur mur-suite">
      <div className="mur-tete">
        <h2 className="slogan">Tout est parti de six affiches.</h2>
        <p className="chapeau-mur">
          C’est la campagne de Shun pour 2027, et cette page en est la suite. Choisis une affiche pour la voir en grand{fixe ? "." : ", ou pour y entrer."}
        </p>
      </div>
      <ul className="mur-affiches">{AFFICHES.map((a, i) => vignette(a, i, "(min-width: 900px) 30vw, 46vw"))}</ul>
      <div className="mur-tete mur-essenza">
        <h3 className="slogan slogan-m">Et pour Essenza, le flacon donne l’heure.</h3>
        <p className="chapeau-mur">La boutique a sa propre campagne : chaque flacon est une horloge.</p>
      </div>
      <ul className="bande" tabIndex={0} aria-label="Affiches de la campagne Essenza">
        {CAMPAGNE_ESSENZA.map((a, i) => vignette(a, AFFICHES.length + i, "(min-width: 900px) 20vw, 60vw"))}
      </ul>

      <Dialog.Root open={affiche !== null} onOpenChange={(o) => !o && choisir(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="voile" />
          <Dialog.Content
            className="visionneuse"
            aria-describedby={undefined}
            onCloseAutoFocus={(e) => {
              e.preventDefault()
              origine.current?.focus({ preventScroll: true })
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") tourner(1)
              if (e.key === "ArrowLeft") tourner(-1)
            }}
          >
            {affiche && (
              <>
                <Picture key={affiche.id} id={affiche.id} alt={affiche.description} sizes="(min-width: 900px) 52vh, 92vw" className="visionneuse-image" eager />
                <div className="visionneuse-cote">
                  <Dialog.Title className="slogan slogan-m">{affiche.titre}</Dialog.Title>
                  <div className="visionneuse-actions">
                    {affiche.vers && !fixe && (
                      <button type="button" className="bouton bouton-orange" data-vers={affiche.vers} onClick={() => entrer(affiche.vers!, () => choisir(null))}>
                        Entrer dans l’affiche
                      </button>
                    )}
                    <button type="button" className="bouton bouton-ligne" onClick={() => tourner(-1)}>
                      Précédente
                    </button>
                    <button type="button" className="bouton bouton-ligne" onClick={() => tourner(1)}>
                      Suivante
                    </button>
                    <Dialog.Close className="bouton bouton-ligne">Fermer</Dialog.Close>
                  </div>
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  )
}

/** La visionneuse vit hors de la page : on ferme, puis on relaie la demande au lien équivalent. */
function entrer(vers: string, fermer: () => void) {
  fermer()
  window.setTimeout(() => document.querySelector<HTMLElement>(`[data-shun] [data-relais="${vers}"]`)?.click(), 60)
}
