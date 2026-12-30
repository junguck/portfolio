import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as Pointeur } from "react"
import { media } from "../../data/media"
import { allerA } from "../../lib/defilement"
import Arrow from "../../ui/Arrow"
import Picture from "../../ui/Picture"
import Fenetre from "../outils/Fenetre"
import { useScene } from "../outils/useScene"
import { affiches } from "../textes"
import type { MurAffiches } from "./mur"

const rapport = (id: string) => {
  const fiche = media[id]
  return fiche ? fiche.w / fiche.h : 0.5625
}

export default function Affiches() {
  const section = useRef<HTMLDivElement>(null)
  const salle = useRef<HTMLDivElement>(null)
  const cadre = useRef<HTMLDivElement>(null)
  const [courante, setCourante] = useState(0)
  const [ouverte, setOuverte] = useState<number | null>(null)
  const [posee, setPosee] = useState(false)
  const [chargee, setChargee] = useState(-1)

  const { scene, etat } = useScene<MurAffiches>(salle, () =>
    import("./mur").then((m) => m.creerMur(section.current!, { siIndex: setCourante, siPosee: () => setPosee(true) })),
  )
  const vivante = etat !== "fixe"

  /** Fait défiler la page jusqu'à ce que l'affiche soit au centre du mur. */
  const amener = useCallback(
    (i: number, duree = 0.8) => {
      const bloc = section.current
      if (!bloc || !scene.current) return
      const haut = bloc.getBoundingClientRect().top + window.scrollY
      allerA(haut + scene.current.progresDe(i) * (bloc.offsetHeight - window.innerHeight), { duree })
    },
    [scene],
  )

  const ouvrir = (i: number) => {
    setPosee(!vivante)
    setOuverte(i)
  }

  // La feuille quitte le mur et vient se poser exactement à la place de l'image.
  useEffect(() => {
    scene.current?.ouvrir(ouverte, ouverte === null ? null : () => cadre.current?.getBoundingClientRect() ?? null)
    if (ouverte !== null) amener(ouverte)
  }, [ouverte, scene, amener])

  useEffect(() => {
    const bloc = cadre.current
    if (ouverte === null || !bloc) return
    const pret = () => setChargee(ouverte)
    if (bloc.querySelector("img")?.complete) pret()
    bloc.addEventListener("load", pret, true)
    return () => bloc.removeEventListener("load", pret, true)
  }, [ouverte])

  // Glisser à l'horizontale fait défiler la page : une seule source de vérité.
  const glisse = useRef({ actif: false, x: 0, total: 0, vitesse: 0, t: 0 })
  const elan = useRef(0)
  const deplacer = (pixels: number) => {
    const bloc = section.current
    if (!bloc || !scene.current) return
    allerA(window.scrollY - scene.current.part(pixels) * (bloc.offsetHeight - window.innerHeight), { immediat: true })
  }
  const poser = (e: Pointeur<HTMLDivElement>) => {
    if (e.button !== 0 || !vivante) return
    cancelAnimationFrame(elan.current)
    glisse.current = { actif: true, x: e.clientX, total: 0, vitesse: 0, t: e.timeStamp }
  }
  const bouger = (e: Pointeur<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const g = glisse.current
    if (e.pointerType === "mouse") {
      scene.current?.pointeur(e.clientX - r.left, e.clientY - r.top)
      if (!g.actif) e.currentTarget.style.cursor = scene.current?.viser(e.clientX - r.left, e.clientY - r.top) != null ? "pointer" : "grab"
    }
    if (!g.actif) return
    const dx = e.clientX - g.x
    g.total += Math.abs(dx)
    if (g.total < 6) return
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.style.cursor = "grabbing"
    g.vitesse = g.vitesse * 0.6 + (dx / Math.max(1, e.timeStamp - g.t)) * 0.4
    g.x = e.clientX
    g.t = e.timeStamp
    deplacer(dx)
  }
  const lacher = (e: Pointeur<HTMLDivElement>) => {
    const g = glisse.current
    if (!g.actif) return
    g.actif = false
    e.currentTarget.style.cursor = "grab"
    if (g.total < 6) {
      const r = e.currentTarget.getBoundingClientRect()
      const i = scene.current?.viser(e.clientX - r.left, e.clientY - r.top)
      if (i != null) ouvrir(i)
      return
    }
    let avant = performance.now()
    const continuer = (t: number) => {
      const dt = Math.min(40, t - avant)
      avant = t
      deplacer(g.vitesse * dt)
      g.vitesse *= Math.exp(-dt / 320)
      if (Math.abs(g.vitesse) > 0.02) elan.current = requestAnimationFrame(continuer)
    }
    if (e.type !== "pointercancel") elan.current = requestAnimationFrame(continuer)
  }
  useEffect(() => () => cancelAnimationFrame(elan.current), [])

  const suivante = (sens: 1 | -1) => ouverte !== null && ouvrir((ouverte + sens + affiches.length) % affiches.length)
  const fiche = ouverte === null ? null : affiches[ouverte]

  return (
    <div className="at-affiches" ref={section} data-fixe={!vivante}>
      {vivante ? (
        <div
          className="at-salle"
          ref={salle}
          data-prete={etat === "prete"}
          onPointerDown={poser}
          onPointerMove={bouger}
          onPointerUp={lacher}
          onPointerCancel={lacher}
        >
          <ul className="at-liste" aria-label="Les vingt affiches">
            {affiches.map((a, i) => (
              <li key={a.id}>
                <button type="button" onFocus={(e) => e.currentTarget.matches(":focus-visible") && amener(i)} onClick={() => ouvrir(i)}>
                  Voir l'affiche « {a.titre} »
                </button>
              </li>
            ))}
          </ul>
          <div className="at-cartel page" data-cache={ouverte !== null}>
            <p key={courante} className="at-cartel-titre titre titre-m" aria-hidden="true">
              {affiches[courante].titre}
            </p>
            <button type="button" className="bouton bouton-plein" tabIndex={-1} aria-hidden="true" onPointerDown={(e) => e.stopPropagation()} onClick={() => ouvrir(courante)}>
              Décrocher
            </button>
          </div>
        </div>
      ) : (
        <ul className="at-rangee sans-barre" >
          {affiches.map((a, i) => (
            <li key={a.id} style={{ aspectRatio: rapport(a.id) }}>
              <button type="button" onClick={() => ouvrir(i)}>
                <Picture id={a.id} alt={`Voir l'affiche « ${a.titre} »`} sizes="(min-width: 700px) 30vw, 70vw" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Fenetre ouverte={fiche !== null} fermer={() => setOuverte(null)} nom={fiche?.titre ?? ""} tourner={suivante} className={vivante ? "at-vue" : "at-vue at-pleine"}>
        {fiche && ouverte !== null && (
          <div className="at-vue-grille" onClick={(e) => e.target === e.currentTarget && setOuverte(null)}>
            <div className="at-vue-place" onClick={(e) => e.target === e.currentTarget && setOuverte(null)}>
              <div key={fiche.id} ref={cadre} className="at-vue-cadre" data-paysage={rapport(fiche.id) > 1} style={{ "--rapport": rapport(fiche.id) } as CSSProperties} data-montree={posee && chargee === ouverte}>
                <Picture id={fiche.id} eager alt={`Affiche ${fiche.serie}. ${fiche.phrase}`} sizes="(min-width: 900px) 60vw, 92vw" className="h-full w-full" />
              </div>
            </div>
            <div className="at-vue-texte" key={`t-${fiche.id}`} aria-live="polite">
              <h4 className="titre titre-l">{fiche.titre}</h4>
              <p className="texte-l">{fiche.phrase}</p>
            </div>
            <div className="at-vue-boutons">
              <button type="button" className="bouton bouton-trait at-retourne" onClick={() => suivante(-1)} aria-label="Affiche précédente">
                <Arrow />
              </button>
              <button type="button" className="bouton bouton-trait" onClick={() => suivante(1)} aria-label="Affiche suivante">
                <Arrow />
              </button>
              <button type="button" className="bouton bouton-plein" onClick={() => setOuverte(null)}>
                Raccrocher
              </button>
            </div>
          </div>
        )}
      </Fenetre>
    </div>
  )
}
