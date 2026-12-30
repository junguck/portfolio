import type { CSSProperties } from "react"
import { media } from "../../data/media"
import Arrow from "../../ui/Arrow"
import Picture from "../../ui/Picture"
import { BONJOUR, lienWhatsApp, REALISATIONS } from "../contenu"
import Slogan from "./Slogan"

const HALTES = REALISATIONS.length + 1

/** Les réalisations : en 3D chaque texte accompagne sa porte ; sans 3D l'image est dans l'arche. */
export default function Realisations({ fixe }: { fixe: boolean }) {
  return (
    <section id="realisations" data-tableau="nuit" className="ecran suite nuit" style={{ "--course": 6.5 } as CSSProperties} aria-label="Réalisations de Shun">
      <div className="scene">
        {REALISATIONS.map((r, i) => {
          const image = r.images.find((id) => media[id])
          return (
            <article key={r.id} className="bloc bloc-projet" data-cote={i % 2 ? "droite" : "gauche"} data-de={(i + 0.2) / HALTES} data-a={(i + 0.82) / HALTES}>
              {fixe && image && <Picture id={image} alt={`Aperçu de ${r.nom}`} sizes="(min-width: 900px) 34vw, 80vw" className="arche" />}
              {fixe && !image && <div className="arche arche-vide" style={{ "--haut": r.fond, "--bas": r.lumiere } as CSSProperties} aria-hidden="true" />}
              <div className="projet-texte">
                <Slogan niveau={2} lignes={[r.nom]} className="slogan-projet" />
                <p className="accroche">{r.accroche}</p>
                <p className="detail">{r.detail}</p>
                <p className="etat">
                  <strong>{r.genre}.</strong> {r.etat}.
                </p>
                {r.liens.length > 0 && (
                  <div className="actions">
                    {r.liens.map((l, k) => (
                      <a key={l.href} className={`bouton ${k ? "bouton-ligne" : "bouton-clair"}`} href={l.href} target="_blank" rel="noreferrer">
                        {l.nom}
                        <Arrow out />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </article>
          )
        })}
        <div className="bloc bloc-tienne" data-de={(HALTES - 0.8) / HALTES} data-a={(HALTES - 0.34) / HALTES}>
          <Slogan lignes={["La prochaine porte,", "c’est la tienne."]} />
          <a className="bouton bouton-clair" href={lienWhatsApp(BONJOUR)} target="_blank" rel="noreferrer">
            Parle-nous de ton projet
          </a>
        </div>
      </div>
    </section>
  )
}
