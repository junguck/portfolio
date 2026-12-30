import Arrow from "../ui/Arrow"
import { projet, type MondeId } from "../data/projets"
import { mise } from "./registre"
import "./mondes.css"

type Props = { id: MondeId; ouvert: boolean; onEtude?: () => void }

/** Le texte posé sur un monde : nom, promesse, faits, liens. Vrai HTML, lisible et cliquable. */
export default function TexteMonde({ id, ouvert, onEtude }: Props) {
  const p = projet(id)
  const { cote, encre, voile } = mise[id]
  const lien = p.liens[0]
  return (
    <article
      className="monde-texte"
      data-ouvert={ouvert}
      data-cote={cote}
      inert={!ouvert}
      style={{ "--monde-encre": encre, "--monde-voile": voile } as React.CSSProperties}
    >
      <div className="page monde-cadre">
        <div className="monde-bloc">
          <h2 className="titre monde-nom" data-long={p.nom.length > 9 && id !== "essenza"}>{p.nom.replace(" by Shun", "")}</h2>
          <p className="monde-ligne texte-l mt-5 max-w-[24ch] font-medium md:mt-7">{p.accroche}</p>
          <p className="monde-ligne mt-4 max-w-[46ch] md:mt-5">
            {p.etat}, {p.annee}. {p.cadre}. {p.techno.slice(0, 5).join(", ")}.
          </p>
          <div className="monde-ligne mt-6 flex flex-wrap gap-3 md:mt-8">
            {lien && (
              <a href={lien.href} target="_blank" rel="noreferrer" className="bouton monde-bouton-plein">
                {lien.nom}
                <Arrow out />
              </a>
            )}
            <button type="button" onClick={onEtude} className="bouton monde-bouton-trait">
              Voir le projet
              <Arrow />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
