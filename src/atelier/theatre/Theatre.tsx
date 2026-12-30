import { useRef, useState, type CSSProperties } from "react"
import { projet } from "../../data/projets"
import Picture from "../../ui/Picture"
import Fenetre from "../outils/Fenetre"
import { useScene } from "../outils/useScene"
import { personnages, type Personnage } from "../textes"
import type { SceneTheatre } from "./scene"

const DOSSIER = `${import.meta.env.BASE_URL}atelier/theatre/`

/** Les expressions de la planche : celle qu'on choisit s'ouvre comme une porte. */
function Expressions({ p, actif }: { p: Personnage; actif: boolean }) {
  const [choisie, setChoisie] = useState(0)
  return (
    <div className="at-mines">
      <div className="at-mines-rang">
        {p.expressions.map((nom, i) => (
          <button key={nom} type="button" className="at-mine" aria-pressed={i === choisie} aria-label={nom} onClick={() => setChoisie(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setChoisie(i)}>
            <img src={`${DOSSIER}visage-${p.cle}-${i}.avif`} alt="" width={264} height={322} loading={actif ? "eager" : "lazy"} decoding="async" draggable={false} />
          </button>
        ))}
      </div>
      <p className="at-mines-nom" aria-live="polite">{p.expressions[choisie]}</p>
    </div>
  )
}

export default function Theatre() {
  const film = projet("film")
  const section = useRef<HTMLDivElement>(null)
  const salle = useRef<HTMLDivElement>(null)
  const [acte, setActe] = useState(0)
  const [planche, setPlanche] = useState<Personnage | null>(null)
  const [pleine, setPleine] = useState(false)

  const { scene, etat } = useScene<SceneTheatre>(salle, async () => {
    const [m, contours] = await Promise.all([import("./scene"), fetch(`${DOSSIER}contours.json`).then((r) => r.json())])
    return m.creerTheatre(section.current!, contours, setActe)
  })
  const fixe = etat === "fixe"
  const place = (e: { clientX: number; clientY: number; currentTarget: HTMLElement }) => {
    const r = e.currentTarget.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top] as const
  }

  const ouvrir = (p: Personnage) => {
    setPleine(false)
    setPlanche(p)
  }

  return (
    <div className="at-theatre" ref={section} data-fixe={fixe} data-prete={etat === "prete"}>
      <div
        className="at-plateau"
        ref={salle}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" || !scene.current) return
          const [x, y] = place(e)
          scene.current.pointeur(x, y)
          e.currentTarget.style.cursor = scene.current.touche(x, y) ? "pointer" : ""
        }}
        onClick={(e) => {
          if (e.target instanceof Element && e.target.closest("button")) return
          const [x, y] = place(e)
          if (scene.current?.touche(x, y)) scene.current.tourner()
        }}
      >
        <div className="at-acte at-ouverture page" data-actif={fixe || acte === 0}>
          <h3 className="titre titre-l">
            {film.nom.split(/(?<=,) /).map((vers) => (
              <span key={vers}>{vers} </span>
            ))}
          </h3>
          <p className="texte-l">Un court-métrage d'animation. Six portes, sept personnages.</p>
        </div>

        {personnages.map((p, i) => (
          <article key={p.cle} className="at-acte at-role page" data-actif={fixe || acte === i + 1} style={{ "--teinte": p.couleur } as CSSProperties}>
            {fixe && (
              <div className="at-role-fixe">
                <Picture id={p.planche} alt={`Planche du personnage : ${p.nom}`} sizes="(min-width: 900px) 50vw, 92vw" className="h-auto w-full" />
              </div>
            )}
            <div className="at-role-texte">
              <h4 className="titre titre-l">{p.nom}</h4>
              <p className="texte-l">{p.phrase}</p>
              <Expressions p={p} actif={Math.abs(acte - i - 1) < 2} />
              <div className="at-role-boutons">
                <button type="button" className="bouton at-bouton-clair" onClick={() => ouvrir(p)}>
                  Voir la planche
                </button>
                {!fixe && (
                  <button type="button" className="bouton at-bouton-ligne" onClick={() => scene.current?.tourner()}>
                    Retourner
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}

        <div className="at-acte at-salut page" data-actif={fixe || acte === 7}>
          <h4 className="titre titre-l">La suite se tourne en 3D</h4>
          <p className="texte-l">Le scénario et les planches de personnages sont faits. L'animation est la prochaine étape, pour un film de sept minutes.</p>
        </div>
      </div>

      <Fenetre ouverte={planche !== null} fermer={() => setPlanche(null)} nom={planche ? `Planche : ${planche.nom}` : ""} className="at-planche">
        {planche && (
          <>
            <div className="at-planche-zone" data-defile data-pleine={pleine} tabIndex={0} role="group" aria-label="Planche, défilement libre">
              <button type="button" onClick={() => setPleine((v) => !v)} aria-label={pleine ? "Voir la planche entière" : "Agrandir la planche"}>
                <Picture id={planche.planche} eager alt={`Planche complète : ${planche.nom}, vues, expressions et actions`} sizes={pleine ? "1600px" : "95vw"} />
              </button>
            </div>
            <div className="at-planche-barre">
              <p className="titre titre-m">{planche.nom}</p>
              <button type="button" className="bouton at-bouton-ligne" onClick={() => setPleine((v) => !v)}>{pleine ? "Réduire" : "Agrandir"}</button>
              <button type="button" className="bouton at-bouton-clair" onClick={() => setPlanche(null)}>Fermer</button>
            </div>
          </>
        )}
      </Fenetre>
    </div>
  )
}
