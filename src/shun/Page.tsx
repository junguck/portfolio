import { useCallback, useState, type CSSProperties } from "react"
import { getTier, type Tier } from "../lib/quality"
import Picture from "../ui/Picture"
import Wordmark from "../ui/Wordmark"
import Affiches from "./composants/Affiches"
import Contact from "./composants/Contact"
import Offre from "./composants/Offre"
import Realisations from "./composants/Realisations"
import Slogan from "./composants/Slogan"
import Toile from "./composants/Toile"
import { AFFICHES, BONJOUR, lienWhatsApp, shun } from "./contenu"

const course = (n: number) => ({ "--course": n }) as CSSProperties

export default function Page() {
  const [palier, setPalier] = useState<Tier>(getTier)
  const fixe = palier === "static"
  const echouer = useCallback(() => setPalier("static"), [])
  const affiche = (i: number) =>
    fixe && <Picture id={AFFICHES[i].id} alt={AFFICHES[i].description} sizes="(min-width: 900px) 34vw, 80vw" className="affiche-fixe" eager={i === 0} />

  return (
    <div data-shun className="shun" data-rendu={fixe ? "fixe" : "vivant"} data-encre="claire" data-signature="oui">
      <a className="saut" href="#message">
        Aller au contact
      </a>
      {palier !== "static" && <Toile palier={palier} onEchec={echouer} />}

      <header className="menu">
        <a className="menu-mot" href="#ouvert" aria-label="Shun, haut de la page">
          <Wordmark text="shun" />
        </a>
        <nav aria-label="Sections">
          <a href="#services">Services</a>
          <a href="#realisations" data-vers={fixe ? undefined : "nuit:0.08"}>
            Réalisations
          </a>
          <a href="#affiches" className="menu-large">Affiches</a>
          <a href="#message">Contact</a>
        </nav>
      </header>

      <main>
        <section id="ouvert" data-tableau="ouvert" className="ecran" style={course(1.7)}>
          <div className="scene">
            <div className="bloc bloc-ouvert" data-de="-1" data-a="0.18">
              <Slogan niveau={1} lignes={["2027.", "C’est ouvert."]} className="slogan-xl" />
              <div className="bloc-ouvert-bas">
                <p className="chapeau">Shun est une entreprise numérique de Yaoundé. On conçoit et on développe des sites, des applis, des logiciels et des outils de gestion.</p>
                <div className="actions">
                  <a className="bouton bouton-clair" href={lienWhatsApp(BONJOUR)} target="_blank" rel="noreferrer">
                    Écris-nous sur WhatsApp
                  </a>
                  {!fixe && (
                    <button type="button" className="bouton bouton-ligne" data-vers="lettres:0.26">
                      Passe la porte
                    </button>
                  )}
                </div>
              </div>
            </div>
            {affiche(0)}
          </div>
        </section>

        <section id="sites" data-tableau="lettres" className="ecran suite orange" style={course(3.4)}>
          <div className="scene">
            <div className="bloc bloc-haut" data-de="0.16" data-a="0.43">
              <Slogan lignes={["On ne fait pas", "que des sites."]} />
              <p className="chapeau">Applis, logiciels, outils de gestion : on construit la solution dont tu as besoin.</p>
              <p className="coordonnees">
                <a href={shun.whatsapp}>{shun.telephone}</a>
                <a href={`mailto:${shun.email}`}>{shun.email}</a>
              </p>
            </div>
            {!fixe && (
              <div className="bloc bloc-ensuite" data-de="0.6" data-a="0.78">
                <Slogan lignes={["Une boutique,", "une librairie,", "un billard."]} />
                <p className="chapeau">Trois projets différents, une seule équipe. Entre, on te montre.</p>
              </div>
            )}
            {affiche(1)}
          </div>
        </section>

        <Realisations fixe={fixe} />

        <section id="plus-tard" data-tableau="cadran" className="ecran suite cadran" style={course(2.8)}>
          <div className="scene">
            <div className="bloc bloc-haut" data-de="0.22" data-a="2">
              <Slogan lignes={["Plus tard n’est", "pas une date."]} />
              <p className="chapeau">Même si ton idée n’est pas encore claire, écris-nous. On la met à plat avec toi.</p>
              <div className="actions">
                <a className="bouton bouton-clair" href="#message">
                  Écris-nous maintenant
                </a>
              </div>
            </div>
            {affiche(2)}
          </div>
        </section>

        <Offre />
        <Affiches fixe={fixe} />
        <Contact fixe={fixe} />
      </main>

      <footer className="pied">
        <Wordmark text="shun" title="Shun" className="pied-mot" />
        <div className="pied-bas">
          <p>Shun, entreprise numérique. Yaoundé, Cameroun.</p>
          <p>
            <a className="lien" href="/">
              Site conçu par Bryan JUN GUCK
            </a>
          </p>
        </div>
      </footer>

      <div className="signature">
        <a href="#ouvert" className="signature-mot" aria-label="Shun, haut de la page" tabIndex={-1}>
          <Wordmark text="shun" />
        </a>
        <p className="signature-contact">
          <a href={shun.whatsapp}>{shun.telephone}</a>
          <a href={`mailto:${shun.email}`}>{shun.email}</a>
        </p>
      </div>
      {/* Relais pour la visionneuse, qui s'affiche hors de la page */}
      <div hidden>
        {AFFICHES.map((a) => a.vers && <button key={a.id} type="button" data-relais={a.vers} data-vers={a.vers} />)}
      </div>
    </div>
  )
}
