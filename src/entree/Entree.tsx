import { useEffect, useRef, useState } from "react"
import Wordmark from "../ui/Wordmark"
import { retenirJun } from "./choix"
import "./entree.css"

type Version = "simple" | "jun"

const VERSIONS: { id: Version; nom: string; texte: string; langue?: string; href: string }[] = [
  { id: "simple", nom: "Version simple", texte: "Brève présentation.", href: "/simple/" },
  { id: "jun", nom: "Version Jun", texte: "Are you ready for what you’re about to see?", langue: "en", href: "/?version=jun" },
]

/** L'entrée : deux portes, deux façons de visiter. Rien de lourd n'est chargé avant le choix. */
export default function Entree({ onJun, preparer }: { onJun: () => void; preparer: () => void }) {
  const [choisie, setChoisie] = useState<Version | null>(null)
  const minuterie = useRef(0)

  useEffect(() => {
    // Retour arrière depuis la version simple : les portes se referment.
    const revenir = (e: PageTransitionEvent) => e.persisted && setChoisie(null)
    window.addEventListener("pageshow", revenir)
    return () => {
      window.removeEventListener("pageshow", revenir)
      clearTimeout(minuterie.current)
    }
  }, [])

  const entrer = (v: (typeof VERSIONS)[number]) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
    e.preventDefault()
    if (choisie) return
    setChoisie(v.id)
    if (v.id === "jun") preparer()
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    minuterie.current = window.setTimeout(() => {
      if (v.id === "simple") return window.location.assign(v.href)
      retenirJun()
      onJun()
    }, calme ? 0 : 850)
  }

  return (
    <main className="entree" data-choisie={choisie ?? undefined}>
      <header className="entree-tete">
        <Wordmark text="bryan" title="Bryan JUN GUCK" className="entree-logo" />
        <h1>Choisissez votre porte</h1>
      </header>
      {VERSIONS.map((v) => (
        <a key={v.id} href={v.href} className="entree-pan" data-version={v.id} onClick={entrer(v)} onPointerEnter={v.id === "jun" ? preparer : undefined} onFocus={v.id === "jun" ? preparer : undefined}>
          <span className="entree-porte" aria-hidden="true">
            <img src={`/entree/${v.id}.webp`} alt="" width="600" height="968" />
            <span className="entree-battant"><span /></span>
          </span>
          <span className="entree-texte">
            <strong>{v.nom}</strong>
            <span lang={v.langue}>{v.texte}</span>
          </span>
        </a>
      ))}
    </main>
  )
}
