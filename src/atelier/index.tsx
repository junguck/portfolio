import { useEffect, useRef, useState } from "react"
import Affiches from "./affiches/Affiches"
import Campus from "./campus/Campus"
import Theatre from "./theatre/Theatre"
import "./atelier.css"

export default function Atelier() {
  const entete = useRef<HTMLElement>(null)
  const [vue, setVue] = useState(false)

  useEffect(() => {
    const element = entete.current
    if (!element) return
    const observateur = new IntersectionObserver(([e]) => e.isIntersecting && setVue(true), { threshold: 0.4 })
    observateur.observe(element)
    return () => observateur.disconnect()
  }, [])

  return (
    <section id="atelier" aria-labelledby="atelier-titre" className="atelier bg-mur text-encre">
      <header ref={entete} className="at-entete page" data-vue={vue}>
        <h2 id="atelier-titre" className="titre titre-xl">
          L'atelier
        </h2>
        <p className="texte-l">Des affiches, les personnages d'un film et un campus en maquette.</p>
      </header>
      <h3 className="sr-only">Affiches</h3>
      <Affiches />
      <Theatre />
      <Campus />
    </section>
  )
}
