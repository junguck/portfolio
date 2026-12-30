import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import Chargement from "./accueil/Chargement"
import { projets } from "./data/projets"
import { demarrerDefilement } from "./lib/defilement"
import { getTier } from "./lib/quality"
import Contact from "./site/Contact"
import Fiche from "./site/Fiche"
import Nav from "./site/Nav"
import Adaptation from "./site/Adaptation"
import Parcours, { Services } from "./site/Parcours"
import PassageFixe from "./site/PassageFixe"
import Projets from "./site/Projets"
import "./passage/passage.css"
import "./site/site.css"

const Passage = lazy(() => import("./passage/Passage"))
const Atelier = lazy(() => import("./atelier"))
const Labo = lazy(() => import("./lab"))

/** Charge une section lourde seulement quand on s'en approche. */
function Bientot({ id, children }: { id: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [proche, setProche] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    const vue = new IntersectionObserver(([e]) => e.isIntersecting && setProche(true), { rootMargin: "120% 0px" })
    vue.observe(ref.current)
    return () => vue.disconnect()
  }, [])
  return (
    <div ref={ref} id={id} data-bientot={proche ? undefined : ""} style={proche ? undefined : { minHeight: "100svh" }}>
      {proche && <Suspense fallback={<div data-bientot="" style={{ minHeight: "100svh" }} />}>{children}</Suspense>}
    </div>
  )
}

const depuisAdresse = () => {
  const id = window.location.hash.match(/^#projet-([\w-]+)$/)?.[1]
  return id && projets.some((p) => p.id === id && !p.verrou) ? id : null
}

export default function App() {
  const [tier] = useState(getTier)
  const [fiche, setFiche] = useState<string | null>(depuisAdresse)

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual"
    return demarrerDefilement()
  }, [])

  const ouvrirFiche = useCallback((id: string | null) => {
    setFiche(id)
    history.replaceState(null, "", id ? `#projet-${id}` : window.location.pathname + window.location.search)
  }, [])

  return (
    <>
      <a href="#projets" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:bg-encre focus:px-4 focus:py-3 focus:text-mur">
        Aller aux projets
      </a>
      {tier !== "static" && <Chargement />}
      <Nav />
      <main>
        {tier === "static" ? (
          <PassageFixe onProjet={ouvrirFiche} />
        ) : (
          <Suspense fallback={<div style={{ height: "100svh" }} />}>
            <Passage tier={tier} onProjet={ouvrirFiche} />
          </Suspense>
        )}
        <Projets onOuvrir={ouvrirFiche} />
        <Bientot id="atelier"><Atelier /></Bientot>
        <Services />
        <Adaptation />
        <Bientot id="labo"><Labo /></Bientot>
        <Parcours />
        <Contact />
      </main>
      <Fiche id={fiche} onChange={ouvrirFiche} />
      <div className="volet" id="volet" aria-hidden="true" />
    </>
  )
}
