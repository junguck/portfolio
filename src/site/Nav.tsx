import { useEffect, useState } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { profil } from "../data/profil"
import { shun } from "../data/projets"
import { figer } from "../lib/defilement"
import { changerLumiere, useLumiere } from "../lib/lumiere"
import { traverser } from "../lib/traversee"
import Wordmark from "../ui/Wordmark"

const liens = [
  { nom: "Projets", cible: "#projets" },
  { nom: "Atelier", cible: "#atelier" },
  { nom: "Labo", cible: "#labo" },
  { nom: "Parcours", cible: "#parcours" },
  { nom: "Contact", cible: "#contact" },
]

function Interrupteur({ className = "" }: { className?: string }) {
  const valeur = useLumiere()
  const nuit = valeur === "nuit"
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!nuit}
      aria-label="Lumière du studio"
      title={nuit ? "Allumer" : "Éteindre"}
      onClick={() => changerLumiere(nuit ? "jour" : "nuit")}
      className={`interrupteur ${className}`}
    >
      <span className="interrupteur-porte" />
    </button>
  )
}

export default function Nav() {
  const [ouvert, setOuvert] = useState(false)
  useEffect(() => figer(ouvert), [ouvert])

  const aller = (cible: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    setOuvert(false)
    figer(false)
    traverser(cible)
  }

  return (
    <header className="nav">
      <a href="#accueil" onClick={aller("#accueil")} className="nav-bloc nav-logo" aria-label="Bryan, retour à l'accueil">
        <Wordmark text="bryan" className="h-7 w-auto translate-y-[3px]" />
      </a>

      <div className="nav-bloc ml-auto">
        <nav aria-label="Navigation principale" className="hidden items-center lg:flex">
          {liens.map((l) => (
            <a key={l.cible} href={l.cible} onClick={aller(l.cible)} className="nav-lien">
              {l.nom}
            </a>
          ))}
          <a href={shun.href} className="nav-lien">Shun</a>
          <a href={profil.cv} target="_blank" rel="noreferrer" className="nav-lien">CV</a>
        </nav>
        <Interrupteur />
        <Dialog.Root open={ouvert} onOpenChange={setOuvert}>
          <Dialog.Trigger className="nav-lien min-w-[4.5rem] justify-center lg:!hidden">Menu</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Content className="menu" aria-describedby={undefined}>
              <Dialog.Title className="sr-only">Menu</Dialog.Title>
              <Dialog.Close className="nav-lien absolute right-3 top-3 min-w-[4.5rem] justify-center bg-mur text-encre">Fermer</Dialog.Close>
              <nav aria-label="Menu" className="flex flex-col">
                {liens.map((l) => (
                  <a key={l.cible} href={l.cible} onClick={aller(l.cible)} className="menu-lien">{l.nom}</a>
                ))}
                <a href={shun.href} className="menu-lien">Shun</a>
              </nav>
              <div className="mt-auto flex flex-wrap gap-x-6 gap-y-2 pt-8 text-lg font-semibold">
                <a href="/simple/" className="lien">Version simple</a>
                <a href={profil.cv} target="_blank" rel="noreferrer" className="lien">CV</a>
                <a href={profil.github} target="_blank" rel="noreferrer" className="lien">GitHub</a>
                <a href={profil.linkedin} target="_blank" rel="noreferrer" className="lien">LinkedIn</a>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </header>
  )
}
