import { projet, type MondeId } from "../data/projets"
import { traverser } from "../lib/traversee"
import { ecransVers, etapes } from "./etapes"

type Props = { index: number; vers: (ecrans: number) => number }

const nom = (id: string) => (id === "accueil" ? "Accueil" : id === "shun" ? "Shun" : projet(id as MondeId).nom.replace(" by Shun", ""))
const couleur = (id: string) => (id === "accueil" ? "#ecebe9" : id === "shun" ? "#ff5114" : projet(id as MondeId).porte.fond)

export default function Portes({ index, vers }: Props) {
  return (
    <nav className="portes" aria-label="Mondes">
      {etapes.map((e, i) => (
        <button
          key={e.id}
          type="button"
          className="porte-lien"
          aria-current={i === index}
          style={{ "--couleur": couleur(e.id) } as React.CSSProperties}
          onClick={() => traverser(() => vers(i === 0 ? 0 : ecransVers(i, 0.16)))}
        >
          <span>{nom(e.id)}</span>
          <span aria-hidden="true" />
        </button>
      ))}
    </nav>
  )
}
