import { useEffect } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { AnimatePresence, motion } from "motion/react"
import { projets } from "../data/projets"
import { media } from "../data/media"
import { figer } from "../lib/defilement"
import Arrow from "../ui/Arrow"
import Picture from "../ui/Picture"

const ouvrables = projets.filter((p) => !p.verrou)
const porte = [0.22, 1, 0.36, 1] as const

/** La pièce derrière la porte : tout sur un projet. */
export default function Fiche({ id, onChange }: { id: string | null; onChange: (id: string | null) => void }) {
  const rang = ouvrables.findIndex((p) => p.id === id)
  const p = rang < 0 ? null : ouvrables[rang]
  const suivant = ouvrables[(rang + 1) % ouvrables.length]
  useEffect(() => figer(!!id), [id])

  return (
    <Dialog.Root open={!!p} onOpenChange={(o) => !o && onChange(null)}>
      <AnimatePresence>
        {p && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-50 bg-black/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                className="fiche sans-barre"
                data-lenis-prevent
                style={{ "--fond": p.porte.fond, "--encre-porte": p.porte.encre, "--lumiere": p.porte.lumiere } as React.CSSProperties}
                initial={{ clipPath: "inset(0 0 0 100%)" }}
                animate={{ clipPath: "inset(0 0 0 0%)" }}
                exit={{ clipPath: "inset(0 0 0 100%)" }}
                transition={{ duration: 0.65, ease: porte }}
              >
                <div className="fiche-image">
                  <motion.div key={p.id} className="h-full" initial={{ scale: 1.12 }} animate={{ scale: 1 }} transition={{ duration: 1.1, ease: porte }}>
                    <Picture id={p.couverture} alt={`Illustration du projet ${p.nom}`} sizes="(min-width: 900px) 45vw, 100vw" eager className="h-full w-full object-cover" />
                  </motion.div>
                </div>
                <div className="fiche-texte">
                  <Dialog.Close className="fiche-fermer">Fermer</Dialog.Close>
                  <Dialog.Title className="titre titre-m pr-24" style={{ "--ouverture": 76 } as React.CSSProperties}>{p.nom}</Dialog.Title>
                  <p className="texte-l mt-5 font-medium">{p.accroche}</p>
                  {p.texte.map((t) => <p key={t} className="mt-4 max-w-[58ch]">{t}</p>)}

                  <dl className="fiche-faits">
                    <div><dt>État</dt><dd>{p.etat}</dd></div>
                    <div><dt>Année</dt><dd>{p.annee}</dd></div>
                    <div><dt>Cadre</dt><dd>{p.cadre}</dd></div>
                    <div className="col-span-full"><dt>Outils</dt><dd>{p.techno.join(", ")}</dd></div>
                  </dl>

                  {p.liens.length > 0 && (
                    <div className="mt-8 flex flex-wrap gap-3">
                      {p.liens.map((l, i) => (
                        <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className={`bouton ${i ? "fiche-trait" : "fiche-plein"}`}>
                          {l.nom}
                          <Arrow out />
                        </a>
                      ))}
                    </div>
                  )}

                  {p.captures?.some((c) => media[c.id]) && (
                    <div className="mt-12 grid gap-8">
                      {p.captures.map((c) => {
                        const vertical = (media[c.id]?.h ?? 0) > (media[c.id]?.w ?? 1)
                        return (
                          <figure key={c.id} className={vertical ? "max-w-[17rem]" : undefined}>
                            <Picture id={c.id} alt={c.legende} sizes={vertical ? "17rem" : "(min-width: 900px) 48vw, 92vw"} className="h-auto w-full" />
                            <figcaption className="mt-3">{c.legende}</figcaption>
                          </figure>
                        )
                      })}
                    </div>
                  )}

                  <button type="button" className="fiche-suivant" onClick={(e) => {
                    onChange(suivant.id)
                    e.currentTarget.closest(".fiche")?.scrollTo(0, 0)
                  }}>
                    <span>Porte suivante</span>
                    <span className="flex items-center gap-3 text-2xl font-semibold">{suivant.nom}<Arrow /></span>
                  </button>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}
