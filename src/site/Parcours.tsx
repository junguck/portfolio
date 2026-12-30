import { certifications, langues, parcours, photos, presentation, services } from "../data/profil"
import Logo from "../ui/Logo"
import Picture from "../ui/Picture"
import Titre from "./Titre"

export function Services() {
  return (
    <section id="services" className="page py-24 md:py-36" aria-labelledby="titre-services">
      <Titre id="titre-services">Ce que je sais faire</Titre>
      <ul className="mt-12">
        {services.map((s) => (
          <li key={s.titre} className="service">
            <h3 className="titre titre-m service-nom">{s.titre}</h3>
            <p className="max-w-[44ch] self-center">{s.texte}</p>
            <ul className="outils">
              {s.outils.map((o) => (
                <li key={o}>
                  <Logo nom={o} />
                  {o}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Parcours() {
  return (
    <section id="parcours" className="py-24 md:py-36" aria-labelledby="titre-parcours">
      <div className="page">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-20">
          <div className="arche-photo">
            <Picture id="portrait" alt="Portrait de Bryan JUN GUCK" sizes="(min-width: 1024px) 40vw, 92vw" className="h-full w-full object-cover" />
          </div>
          <div className="self-end">
            <Titre id="titre-parcours">Avant cette porte</Titre>
            {presentation.map((t, i) => (
              <p key={t} className={i ? "mt-5 max-w-[60ch]" : "texte-l mt-8 max-w-[46ch] font-medium"}>{t}</p>
            ))}
          </div>
        </div>

        <ol className="mt-20 grid gap-x-12 md:grid-cols-2">
          {parcours.map((e) => (
            <li key={e.titre} className="etape">
              <p className="font-semibold text-lueur-texte">{e.periode}</p>
              <div>
                <h3 className="text-xl font-semibold leading-tight">{e.titre}</h3>
                <p className="text-gris">{e.lieu}. {e.type}.</p>
                <p className="mt-3 max-w-[48ch]">{e.texte}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-16 grid gap-12 md:grid-cols-[2fr_1fr]">
          <div>
            <h3 className="titre titre-m" style={{ "--ouverture": 80 } as React.CSSProperties}>Certifications</h3>
            <ul className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2">
              {certifications.map((c) => (
                <li key={c.titre}>
                  <p className="font-semibold">{c.titre}</p>
                  <p className="text-gris">{c.par}, {c.date.toLowerCase()}</p>
                  <p>{c.texte}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="titre titre-m" style={{ "--ouverture": 80 } as React.CSSProperties}>Langues</h3>
            <ul className="mt-6 grid gap-2">
              {langues.map((l) => <li key={l.nom}><span className="font-semibold">{l.nom}</span>, {l.niveau}</li>)}
            </ul>
          </div>
        </div>
      </div>

      <ul className="photos sans-barre mt-20" data-lenis-prevent-touch tabIndex={0} aria-label="Photos d'événements">
        {photos.map((f) => (
          <li key={f.id}>
            <figure>
              <Picture id={f.id} alt={`${f.legende}, ${f.lieu}`} sizes="(min-width: 768px) 40vw, 80vw" className="photo" />
              <figcaption className="mt-3"><span className="font-semibold">{f.legende}</span>, {f.lieu}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  )
}
