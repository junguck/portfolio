import { useState, type CSSProperties } from "react"
import Picture from "../../ui/Picture"
import { BONJOUR, ETAPES, lienWhatsApp, QUESTIONS, SERVICES } from "../contenu"

/** L'offre de Shun : quatre grandes portes qui s'élargissent, la façon de travailler, les questions. */
export default function Offre() {
  const [ouverte, setOuverte] = useState(0)
  return (
    <section id="services" data-mur className="mur offre">
      <div className="mur-tete">
        <h2 className="slogan">Ce qu’on construit pour toi.</h2>
      </div>
      <ul className="offre-portes">
        {SERVICES.map((s, i) => (
          <li key={s.nom} data-ouverte={ouverte === i} style={{ "--fond": s.fond, "--encre": s.encre } as CSSProperties}>
            <button type="button" aria-expanded={ouverte === i} onClick={() => setOuverte(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setOuverte(i)} onFocus={() => setOuverte(i)}>
              <span className="offre-image">
                <Picture id={s.image} alt="" sizes="(min-width: 900px) 30vw, 92vw" />
              </span>
              <span className="offre-texte">
                <span className="offre-nom">{s.nom}</span>
                <span className="offre-detail">
                  <span>
                    {s.texte}
                    <strong>{s.exemple}</strong>
                  </span>
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="methode">
        <h2 className="slogan slogan-m">De ton message à l’ouverture.</h2>
        <ol>
          {ETAPES.map((e, i) => (
            <li key={e.nom} style={{ "--ouvre": `${-18 - i * 24}deg` } as CSSProperties}>
              <span className="methode-porte" aria-hidden="true" />
              <h3>{e.nom}</h3>
              <p>{e.texte}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="questions">
        <div>
          <h2 className="slogan slogan-m">Avant d’écrire.</h2>
          <a className="bouton bouton-orange" href={lienWhatsApp(BONJOUR)} target="_blank" rel="noreferrer">
            Écris-nous sur WhatsApp
          </a>
        </div>
        <div>
          {QUESTIONS.map((x) => (
            <details key={x.q} name="questions">
              <summary>{x.q}</summary>
              <p>{x.r}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
