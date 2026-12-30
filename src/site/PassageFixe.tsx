import { profil } from "../data/profil"
import { mondes, projet, shun } from "../data/projets"
import Arrow from "../ui/Arrow"
import Picture from "../ui/Picture"
import Wordmark from "../ui/Wordmark"
import PortraitFixe from "./PortraitFixe"

/** Version calme du passage : mêmes portes, images fixes. Pour le mouvement réduit et les machines sans WebGL. */
export default function PassageFixe({ onProjet }: { onProjet: (id: string) => void }) {
  return (
    <div id="accueil">
      <section className="page grid min-h-svh items-center gap-10 pb-12 pt-28 md:grid-cols-[1.2fr_1fr]">
        <div>
          <h1><Wordmark text="bryan" title={profil.nom} className="h-auto w-full max-w-[44rem]" /></h1>
          <p className="texte-l mt-10 max-w-[30ch] font-semibold">Développeur et créatif numérique à Yaoundé. Derrière chaque porte, un projet.</p>
          <p className="mt-4">{profil.disponibilite}</p>
        </div>
        <PortraitFixe />
      </section>
      {mondes.map((id) => {
        const p = projet(id)
        const lien = p.liens[0]
        return (
          <section key={id} style={{ background: p.porte.fond, color: p.porte.encre }}>
            <div className="page grid items-center gap-10 py-16 md:grid-cols-2 md:py-24">
              <div>
                <h2 className="titre titre-l" style={{ "--ouverture": 82 } as React.CSSProperties}>{p.nom}</h2>
                <p className="texte-l mt-6 max-w-[28ch] font-medium">{p.accroche}</p>
                <p className="mt-4">{p.etat}, {p.annee}. {p.cadre}.</p>
                <div className="mt-8 flex flex-wrap gap-6 font-semibold">
                  {lien && <a className="underline decoration-2 underline-offset-4" href={lien.href} target="_blank" rel="noreferrer">{lien.nom}</a>}
                  <button type="button" className="underline decoration-2 underline-offset-4" onClick={() => onProjet(id)}>Voir le projet</button>
                </div>
              </div>
              <div className="arche-photo mx-auto !max-h-[70svh]">
                <Picture id={p.couverture} alt="" sizes="(min-width: 768px) 40vw, 90vw" className="h-full w-full object-cover" />
              </div>
            </div>
          </section>
        )
      })}
      <section className="bg-lueur text-[#111]">
        <div className="page flex flex-wrap items-end justify-between gap-8 py-20">
          <Wordmark text="shun" title="Shun" className="h-auto w-[min(100%,34rem)]" />
          <a href={shun.href} className="bouton bg-[#111] text-white">Entrer chez Shun<Arrow /></a>
        </div>
      </section>
    </div>
  )
}
