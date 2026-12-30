import { useState } from "react"
import Picture from "../../ui/Picture"
import { composerMessage, lienCourriel, lienWhatsApp, shun } from "../contenu"
import { signaux } from "../signaux"
import Slogan from "./Slogan"

const BESOINS = ["Un site", "Une appli", "Un logiciel", "Un outil de gestion", "Je ne sais pas encore"]

/** Le contact. Le formulaire prépare un message ; c'est le visiteur qui l'envoie, depuis sa propre messagerie. */
export default function Contact({ fixe }: { fixe: boolean }) {
  const [nom, setNom] = useState("")
  const [besoin, setBesoin] = useState("")
  const [idee, setIdee] = useState("")
  const message = composerMessage({ nom, besoin, idee })

  return (
    <section id="message" data-tableau="bulle" className="message">
      <div className="message-colonne">
        <div className="message-tete" data-de="-0.55">
          <Slogan lignes={["Ton projet", "commence par", "un message."]} />
        </div>
        {fixe && <Picture id="shun-un-message" alt="Affiche : une bulle de message blanche percée d’une porte orange." sizes="(min-width: 900px) 30vw, 80vw" className="affiche-fixe" />}
        <form className="formulaire" onSubmit={(e) => e.preventDefault()}>
          <fieldset>
            <legend>Qu’est-ce qu’il te faut ?</legend>
            <div className="choix">
              {BESOINS.map((b) => (
                <label key={b}>
                  <input
                    type="radio"
                    name="besoin"
                    value={b}
                    checked={besoin === b}
                    onChange={() => {
                      setBesoin(b)
                      signaux.frappe++
                    }}
                  />
                  <span>{b}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="champ">
            <span>Ton idée, en quelques mots</span>
            <textarea
              rows={3}
              value={idee}
              data-lenis-prevent
              onChange={(e) => {
                setIdee(e.target.value)
                signaux.frappe++
              }}
            />
          </label>
          <label className="champ">
            <span>Ton nom</span>
            <input
              type="text"
              autoComplete="name"
              value={nom}
              onChange={(e) => {
                setNom(e.target.value)
                signaux.frappe++
              }}
            />
          </label>
          <div className="envoi">
            <a className="bouton bouton-orange" href={lienWhatsApp(message)} target="_blank" rel="noreferrer">
              Continuer sur WhatsApp
            </a>
            <a className="bouton bouton-ligne" href={lienCourriel(message)}>
              Préparer un e-mail
            </a>
          </div>
          <p className="note">Ton message s’ouvre dans ton appli, prêt à partir. Rien n’est enregistré ici.</p>
        </form>
        <p className="direct">
          Ou directement : <a href={shun.whatsapp} target="_blank" rel="noreferrer">{shun.telephone}</a>, <a href={`mailto:${shun.email}`}>{shun.email}</a>
        </p>
      </div>
    </section>
  )
}
