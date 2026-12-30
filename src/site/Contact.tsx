import { useState } from "react"
import { profil } from "../data/profil"
import { shun } from "../data/projets"
import Arrow from "../ui/Arrow"
import Wordmark from "../ui/Wordmark"
import Titre from "./Titre"

export default function Contact() {
  const [copie, setCopie] = useState(false)
  const copier = async () => {
    try {
      await navigator.clipboard.writeText(profil.email)
      setCopie(true)
      setTimeout(() => setCopie(false), 2200)
    } catch {
      window.location.href = `mailto:${profil.email}`
    }
  }
  const envoyer = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    const objet = `Projet de ${d.get("nom")}`
    window.location.href = `mailto:${profil.email}?subject=${encodeURIComponent(objet)}&body=${encodeURIComponent(String(d.get("message")))}`
  }

  return (
    <section id="contact" className="contact" aria-labelledby="titre-contact">
      <div className="page grid gap-14 py-24 md:py-36 lg:grid-cols-2 lg:gap-24">
        <div>
          <Titre id="titre-contact" className="titre-xl">Entrez donc</Titre>
          <p className="texte-l mt-8 max-w-[34ch] font-medium">
            Un stage, un site, une idée encore floue : écrivez-moi. {profil.disponibilite}.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button type="button" onClick={copier} className="bouton bg-[#111] text-white hover:bg-white hover:text-[#111]">
              <span aria-live="polite">{copie ? "Adresse copiée" : profil.email}</span>
            </button>
            <a href={profil.whatsapp} target="_blank" rel="noreferrer" className="bouton contact-trait">WhatsApp<Arrow out /></a>
          </div>
          <p className="mt-8 flex flex-wrap gap-x-6 gap-y-2 font-semibold">
            <a className="lien-noir" href={profil.github} target="_blank" rel="noreferrer">GitHub</a>
            <a className="lien-noir" href={profil.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            <a className="lien-noir" href={profil.cv} target="_blank" rel="noreferrer">Télécharger le CV</a>
          </p>
        </div>

        <form className="lettre" onSubmit={envoyer}>
          <label>
            <span>Votre nom</span>
            <input name="nom" required autoComplete="name" />
          </label>
          <label>
            <span>Votre message</span>
            <textarea name="message" required rows={6} />
          </label>
          <button type="submit" className="bouton bg-[#111] text-white hover:bg-lueur hover:text-[#111]">
            Préparer le message
            <Arrow />
          </button>
          <p className="text-[0.97rem] text-[#55524e]">Votre messagerie s'ouvre avec le texte déjà écrit. Rien n'est envoyé d'ici.</p>
        </form>
      </div>
      <footer className="page flex flex-wrap items-end justify-between gap-6 pb-10">
        <Wordmark text="bryan jun guck" className="h-auto w-[min(100%,26rem)]" />
        <p>
          {profil.lieu}. La porte d'à côté :{" "}
          <a className="lien-noir font-semibold" href={shun.href}>l'entreprise Shun</a>.{" "}
          <a className="lien-noir font-semibold" href="/simple/">Version simple</a>
        </p>
      </footer>
    </section>
  )
}
