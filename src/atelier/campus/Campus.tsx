import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as Clavier, type PointerEvent as Pointeur } from "react"
import { projet } from "../../data/projets"
import { useLumiere } from "../../lib/lumiere"
import { useScene } from "../outils/useScene"
import { batiments, type Batiment } from "../textes"
import type { Maquette } from "./maquette"

const DOSSIER = `${import.meta.env.BASE_URL}atelier/campus/`
const lire = (h: number) => {
  const minutes = Math.round((h * 60) / 5) * 5
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`
}
/** 0 en plein jour, 1 une fois la nuit tombée. */
const obscurite = (h: number) => Math.min(1, Math.max(0, h < 12 ? (6.9 - h) / 0.9 : (h - 17.2) / 1.5))

/** Fond de la pièce : jour, coucher de soleil, puis nuit. */
const etapes: [number, number[]][] = [
  [0, [236, 235, 233]],
  [0.36, [238, 182, 142]],
  [0.62, [104, 62, 84]],
  [1, [15, 20, 36]],
]
const fondDe = (n: number) => {
  const i = Math.min(etapes.length - 2, etapes.findLastIndex(([p]) => p <= n))
  const [[a, x], [b, y]] = [etapes[i], etapes[i + 1]]
  const t = (n - a) / (b - a)
  return `rgb(${x.map((v, k) => Math.round(v + (y[k] - v) * t)).join(" ")})`
}

export default function Campus() {
  const infos = projet("campus")
  const nuitDuSite = useLumiere() === "nuit"
  const section = useRef<HTMLDivElement>(null)
  const scenique = useRef<HTMLDivElement>(null)
  const [choisi, setChoisi] = useState<Batiment>(batiments[0])
  const [heure, setHeure] = useState(() => (nuitDuSite ? 19.5 : 15.75))
  const [couleurs, setCouleurs] = useState(true)
  const [pret, setPret] = useState("")

  const { scene, etat } = useScene<Maquette>(scenique, () => import("./maquette").then((m) => m.creerMaquette(section.current!, choisi, heure, setPret)))
  const fixe = etat === "fixe"

  // L'heure suit le jour ou la nuit du site quand on bascule l'interrupteur.
  const [lumiereVue, setLumiereVue] = useState(nuitDuSite)
  if (lumiereVue !== nuitDuSite) {
    setLumiereVue(nuitDuSite)
    setHeure(nuitDuSite ? 19.5 : 15.75)
  }

  useEffect(() => scene.current?.heure(heure), [heure, scene, etat])
  useEffect(() => scene.current?.couleurs(couleurs), [couleurs, scene, etat])
  useEffect(() => {
    if (etat === "prete") scene.current?.montrer(choisi)
  }, [choisi, scene, etat])

  const geste = useRef({ actif: false, x: 0, y: 0, t: 0, v: 0 })
  const debuter = (e: Pointeur<HTMLDivElement>) => {
    if (e.button !== 0) return
    geste.current = { actif: true, x: e.clientX, y: e.clientY, t: e.timeStamp, v: 0 }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const tourner = (e: Pointeur<HTMLDivElement>) => {
    const g = geste.current
    if (!g.actif) return
    const [dx, dy, dt] = [e.clientX - g.x, e.clientY - g.y, Math.max(1, e.timeStamp - g.t)]
    Object.assign(g, { x: e.clientX, y: e.clientY, t: e.timeStamp, v: g.v * 0.6 + ((dx * 0.0075) / dt) * 1000 * 0.4 })
    scene.current?.tourner(dx * 0.0075)
    if (e.pointerType === "mouse") scene.current?.incliner(dy * 0.004)
  }
  const lacher = (e: Pointeur<HTMLDivElement>) => {
    if (!geste.current.actif) return
    geste.current.actif = false
    if (e.timeStamp - geste.current.t < 60) scene.current?.lancer(geste.current.v)
  }
  const touches = (e: Clavier) => {
    const sens = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    const haut = { ArrowUp: 1, ArrowDown: -1 }[e.key]
    if (sens) scene.current?.lancer(sens * 1.6)
    if (haut) scene.current?.incliner(haut * 0.12)
    if (sens || haut) e.preventDefault()
  }

  const noir = obscurite(heure)
  const image = `${DOSSIER}${choisi.id}-${noir > 0.5 ? "nuit" : "jour"}.webp`

  return (
    <div className="at-campus" ref={section} data-nuit={noir > 0.5} data-fixe={fixe} style={{ background: fondDe(noir) }}>
      <div
        className="at-table"
        ref={scenique}
        data-prete={etat === "prete" && pret !== ""}
        tabIndex={fixe ? undefined : 0}
        role={fixe ? undefined : "group"}
        aria-label={fixe ? undefined : `Maquette de ${choisi.nom}. Les flèches du clavier la font tourner.`}
        onPointerDown={debuter}
        onPointerMove={tourner}
        onPointerUp={lacher}
        onPointerCancel={lacher}
        onKeyDown={touches}
      >
        {fixe && <img key={image} src={image} alt={`Maquette du bâtiment ${choisi.nom}`} width={1200} height={900} loading="lazy" decoding="async" />}
      </div>

      <div className="at-campus-pages page">
        <div className="at-campus-texte">
          <h3 className="titre titre-l">{infos.nom}</h3>
          <p className="texte-l">Des bâtiments de l'ENSPY, photographiés sur place puis modélisés dans Blender.</p>
        </div>

        <div className="at-campus-bas">
          <div className="at-batiments" role="group" aria-label="Choisir un bâtiment">
            {batiments.map((b) => (
              <button key={b.id} type="button" className="titre" aria-pressed={b.id === choisi.id} onClick={() => setChoisi(b)}>
                {b.nom}
              </button>
            ))}
          </div>
          <div className="at-heure">
            <label htmlFor="at-heure" className="titre titre-m">
              <span className="sr-only">Heure de la journée : </span>
              {lire(heure)}
            </label>
            <input id="at-heure" type="range" min={6.25} max={22} step={0.05} value={heure} aria-valuetext={lire(heure)} onChange={(e) => setHeure(Number(e.target.value))} style={{ "--part": (heure - 6.25) / 15.75 } as CSSProperties} />
          </div>
          {!fixe && (
            <button type="button" className="bouton at-bouton-encre" aria-pressed={!couleurs} onClick={() => setCouleurs((v) => !v)}>
              {couleurs ? "Voir en carton" : "Voir en couleurs"}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
