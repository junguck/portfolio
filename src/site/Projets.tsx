import { useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { depots, familles, projets, type Famille, type Projet } from "../data/projets"
import { profil } from "../data/profil"
import Arrow from "../ui/Arrow"
import Picture from "../ui/Picture"
import Titre from "./Titre"

function Porte({ projet: p, onOuvrir }: { projet: Projet; onOuvrir: (id: string) => void }) {
  // Trois états : entrouverte (public), close mais ouvrable (privé), verrouillée (confidentiel).
  const [refus, setRefus] = useState(false)
  const suite = refus ? "Verrouillée : projet confidentiel" : `${p.etat}, ${p.annee}${p.verrou ? ". Verrouillée" : p.maquette ? ". Aperçu dessiné" : ""}`
  return (
    <motion.li layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
      <button
        type="button"
        className="porte"
        data-etat={p.verrou ? "verrou" : p.liens.length ? "public" : "prive"}
        data-refus={refus || undefined}
        onClick={() => (p.verrou ? setRefus(true) : onOuvrir(p.id))}
        style={{ "--fond": p.porte.fond, "--lumiere": p.porte.lumiere } as React.CSSProperties}
      >
        <span className="porte-cadre">
          <span className="porte-vue">
            {!p.verrou && <Picture id={`app-${p.id}`} alt="" sizes="(min-width: 1360px) 18vw, (min-width: 1024px) 23vw, (min-width: 640px) 31vw, 46vw" className="porte-image" />}
          </span>
          <span className="porte-battant" aria-hidden="true" onAnimationEnd={() => setRefus(false)}>
            {p.verrou ? (
              <svg viewBox="0 0 24 40" className="porte-serrure"><path d="M12 5a7 7 0 0 0-3.4 13.1L6 35h12l-2.6-16.9A7 7 0 0 0 12 5Z" /></svg>
            ) : (
              <span className="porte-bouton" />
            )}
          </span>
        </span>
        <span className="mt-4 block text-left">
          <span className="porte-nom">{p.nom}</span>
          <span className="mt-1.5 block text-[0.97rem] leading-snug text-gris" aria-live={p.verrou ? "polite" : undefined}>{suite}</span>
        </span>
      </button>
    </motion.li>
  )
}

export default function Projets({ onOuvrir }: { onOuvrir: (id: string) => void }) {
  const [famille, setFamille] = useState<Famille | null>(null)
  const grille = useRef<HTMLUListElement>(null)
  const visibles = useMemo(() => projets.filter((p) => !famille || p.familles.includes(famille)), [famille])
  const code = useMemo(() => depots.filter((d) => !famille || d.famille === famille), [famille])

  // Au doigt, il n'y a pas de survol : les portes s'ouvrent en passant au milieu de l'écran.
  useEffect(() => {
    if (!grille.current || !window.matchMedia("(hover: none)").matches) return
    const vue = new IntersectionObserver(
      (entrees) => entrees.forEach((e) => ((e.target as HTMLElement).dataset.ouverte = String(e.isIntersecting))),
      { rootMargin: "-46% 0px -46% 0px" },
    )
    grille.current.querySelectorAll('.porte:not([data-etat="verrou"])').forEach((n) => vue.observe(n))
    return () => vue.disconnect()
  }, [visibles])

  return (
    <section id="projets" className="page py-24 md:py-36" aria-labelledby="titre-projets">
      <Titre id="titre-projets">Toutes les portes</Titre>
      <p className="texte-l mt-6 max-w-[50ch]">
        Vingt-trois projets, du stage au concours. Porte entrouverte : le code ou le site est public. Porte close : c'est privé, mais pousse, elle s'ouvre. Trois restent verrouillées.
      </p>

      <div className="mt-10 flex flex-wrap gap-2" role="group" aria-label="Filtrer les projets">
        {[{ id: null, nom: "Tout" }, ...familles].map((f) => (
          <button key={f.nom} type="button" className="filtre" aria-pressed={famille === f.id} onClick={() => setFamille(f.id)}>
            {f.nom}
          </button>
        ))}
      </div>

      <ul ref={grille} className="portes-grille mt-10">
        <AnimatePresence mode="popLayout" initial={false}>
          {visibles.map((p) => (
            <Porte key={p.id} projet={p} onOuvrir={onOuvrir} />
          ))}
        </AnimatePresence>
      </ul>

      {code.length > 0 && (
        <>
          <h3 className="titre titre-m mt-24" style={{ "--ouverture": 80 } as React.CSSProperties}>Petits dépôts, à ciel ouvert</h3>
          <p className="mt-4 max-w-[52ch]">
            Exercices, premiers jeux et outils. Tout est sur{" "}
            <a className="lien" href={profil.github} target="_blank" rel="noreferrer">github.com/junguck</a>.
          </p>
          <ul className="mt-8 grid gap-x-10 md:grid-cols-2">
            {code.map((d) => (
              <li key={d.href}>
                <a href={d.href} target="_blank" rel="noreferrer" className="depot">
                  <span>
                    <span className="block font-semibold">{d.nom}</span>
                    <span className="block text-gris">{d.texte}</span>
                  </span>
                  <span className="shrink-0 text-right text-gris">{d.langage}</span>
                  <Arrow out className="h-4 w-4 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
