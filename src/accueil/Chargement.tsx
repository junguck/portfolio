import { useEffect, useRef, useState } from "react"
import { gsap } from "gsap"
import { ouvrir, scenePrete } from "./entree"

/** Écran noir, une ligne de lumière : la porte s'ouvre quand la scène est prête. */
export default function Chargement() {
  const racine = useRef<HTMLDivElement>(null)
  const [fini, setFini] = useState(false)

  useEffect(() => {
    let vivant = true
    const fente = racine.current?.querySelector(".chargement-fente")
    if (!fente || !racine.current) return
    const attente = gsap.fromTo(fente, { scaleY: 0.04 }, { scaleY: 0.82, duration: 6, ease: "expo.out" })
    const limite = new Promise((r) => setTimeout(r, 9000))
    Promise.race([Promise.all([scenePrete, document.fonts.ready]), limite]).then(() => {
      if (!vivant) return
      attente.kill()
      gsap
        .timeline({ onComplete: () => setFini(true) })
        .to(fente, { scaleY: 1, duration: 0.3, ease: "power3.out" })
        .to(fente, { width: "120vmax", height: "160vmax", borderRadius: "60vmax 60vmax 0 0", duration: 0.65, ease: "expo.in" })
        .call(ouvrir)
        .to(racine.current, { autoAlpha: 0, duration: 0.35, ease: "none" }, "+=0.02")
    })
    return () => {
      vivant = false
      attente.kill()
    }
  }, [])

  if (fini) return null
  return (
    <div ref={racine} className="chargement" role="status" aria-label="Chargement du portfolio">
      <span className="chargement-fente" />
    </div>
  )
}
