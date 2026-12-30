import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { getTier } from "../lib/quality"
import { experiences } from "./experiences"
import { useNuit } from "./outils/nuit"
import Piece from "./Piece"
import "./labo.css"

/** Lien direct vers une expérience : /?labo=etoffe */
const choixInitial = () => {
  const demande = new URLSearchParams(window.location.search).get("labo")
  return Math.max(0, experiences.findIndex((e) => e.id === demande))
}

export default function Labo() {
  const palier = useMemo(getTier, [])
  const nuit = useNuit()
  const mur = useRef<HTMLDivElement>(null)
  const [choisie, setChoisie] = useState(choixInitial)
  const [ouverte, setOuverte] = useState(true)
  const [vivante, setVivante] = useState<number | null>(null)
  const [vue, setVue] = useState(false)
  const [visible, setVisible] = useState(false)

  // La première porte s'ouvre quand on arrive devant ; hors de l'écran, tout s'arrête.
  useEffect(() => {
    const element = mur.current
    if (!element) return
    const observateur = new IntersectionObserver(
      ([entree]) => {
        setVisible(entree.isIntersecting && entree.intersectionRatio > 0.05)
        if (entree.intersectionRatio > 0.35) setVue(true)
      },
      { threshold: [0, 0.06, 0.36] },
    )
    observateur.observe(element)
    return () => observateur.disconnect()
  }, [])

  // Une seule expérience en mémoire : on ferme et on libère l'ancienne avant de monter la nouvelle.
  const cible = vue && ouverte ? choisie : null
  useEffect(() => {
    if (vivante === cible) return
    if (vivante === null) {
      setVivante(cible)
      return
    }
    const minuterie = setTimeout(() => setVivante(null), 460)
    return () => clearTimeout(minuterie)
  }, [vivante, cible])

  const actionner = (index: number) => {
    setVue(true)
    if (index === choisie) setOuverte((o) => !o)
    else {
      setChoisie(index)
      setOuverte(true)
    }
  }

  const fiche = experiences[choisie]
  const reglages = { calme: palier === "static", leger: palier !== "high", nuit }

  return (
    <section
      id="labo"
      aria-labelledby="labo-titre"
      className="labo bg-mur py-24 text-encre sm:py-32"
      data-vue={vue}
      style={{ "--choix": choisie } as CSSProperties}
    >
      <header className="page flex flex-wrap items-end justify-between gap-x-16 gap-y-5">
        <h2 id="labo-titre" className="labo-titre titre titre-xl">
          Labo
        </h2>
        <p className="texte-l max-w-[25ch] pb-2">Neuf portes, neuf outils. Derrière chacune, une petite expérience à toucher.</p>
      </header>

      <div className="labo-mur" ref={mur}>
        <ul className="contents">
          {experiences.map((e, i) => {
            const estChoisie = i === choisie
            return (
              <li
                key={e.id}
                className="labo-case"
                data-choisie={estChoisie}
                style={{ "--i": i, "--decale": i > choisie ? 1 : 0 } as CSSProperties}
              >
                <button
                  type="button"
                  className="labo-porte"
                  aria-expanded={estChoisie && ouverte}
                  aria-controls={estChoisie ? "labo-piece" : undefined}
                  onClick={() => actionner(i)}
                  onPointerEnter={() => void e.charger()}
                  onFocus={() => void e.charger()}
                >
                  <span className="labo-fente" aria-hidden="true" />
                  <span className="labo-feuille">
                    <span className="labo-nom titre">{e.nom}</span>
                    <span className="labo-outil">{e.outil}</span>
                  </span>
                </button>
                {(estChoisie || vivante === i) && (
                  <div id={estChoisie ? "labo-piece" : undefined} className="contents">
                    <Piece
                      fiche={e}
                      reglages={reglages}
                      vivante={vivante === i}
                      fermer={cible !== i}
                      visible={visible}
                      rouvrir={() => !ouverte && actionner(i)}
                    />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </div>

      <div className="labo-legende" aria-live="polite">
        <div key={fiche.id} className="labo-texte">
          <h3 className="labo-legende-nom titre titre-l">{fiche.nom}</h3>
          <div className="labo-legende-corps">
            <p className="texte-l">{fiche.phrase}</p>
            <p className="font-semibold">{fiche.geste}</p>
            <p className="text-gris">{fiche.credit}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
