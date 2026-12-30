import { useCallback, useEffect, useRef, useState } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"
import { branches, cles, profil, type Branche } from "../data/profil"
import Arrow from "../ui/Arrow"
import Titre from "./Titre"

/** Le panneton de chaque clé ; l'anneau porte le logo de l'outil. */
const DENTS = [
  "M34 138h15v8H40v6h9v10H34Z",
  "M34 134h12v10H34Zm0 16h17v12H34Z",
  "M34 136h17v7H34Zm0 11h11v6H34Zm0 9h17v6H34Z",
  "M34 136h11v26H34Zm11 9h7v8h-7Z",
  "M34 134h17v12H34Zm0 18h10v10H34Z",
  "M34 138h16v6h-7v5h7v13H34Z",
]

function Trousseau() {
  const cadre = useRef<HTMLDivElement>(null)
  const corps = useRef<(HTMLSpanElement | null)[]>([])
  const etats = useRef(cles.map(() => ({ angle: 0, vitesse: 0 })))
  const image = useRef(0)
  const attente = useRef(0)
  const calme = useReducedMotion()
  const vu = useInView(cadre, { once: true, margin: "0px 0px -35% 0px" })
  const [choisie, setChoisie] = useState(0)
  const [derriere, setDerriere] = useState(0)
  const [close, setClose] = useState(false)

  // Chaque clé est un pendule. La boucle s'arrête dès que tout est immobile.
  const balancer = useCallback(() => {
    if (image.current) return
    let avant = performance.now()
    const battre = (t: number) => {
      const dt = Math.min(0.032, (t - avant) / 1000)
      avant = t
      let bouge = false
      etats.current.forEach((e, i) => {
        e.vitesse += (-46 * e.angle - 1.5 * e.vitesse) * dt
        e.angle = Math.max(-38, Math.min(38, e.angle + e.vitesse * dt))
        if (Math.abs(e.angle) > 0.05 || Math.abs(e.vitesse) > 0.4) bouge = true
        else e.angle = e.vitesse = 0
        corps.current[i]?.style.setProperty("transform", `rotate(${e.angle.toFixed(2)}deg)`)
      })
      image.current = bouge ? requestAnimationFrame(battre) : 0
    }
    image.current = requestAnimationFrame(battre)
  }, [])

  const pousser = useCallback((force: (i: number) => number) => {
    if (calme) return
    etats.current.forEach((e, i) => (e.vitesse = Math.max(-190, Math.min(190, e.vitesse + force(i)))))
    balancer()
  }, [calme, balancer])

  useEffect(() => {
    if (vu) pousser((i) => 95 - i * 9)
  }, [vu, pousser])

  useEffect(() => () => {
    cancelAnimationFrame(image.current)
    image.current = 0
    clearTimeout(attente.current)
  }, [])

  const passer = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !e.movementX) return
    pousser((i) => {
      const r = corps.current[i]?.parentElement?.getBoundingClientRect()
      if (!r || e.clientY > r.bottom || e.clientY < r.top) return 0
      const loin = Math.abs(e.clientX - r.left - r.width / 2) / r.width
      return loin < 0.6 ? -e.movementX * 1.6 * (1 - loin) : 0
    })
  }

  // La porte se ferme, change de monde derrière le battant, puis se rouvre.
  const prendre = (i: number) => {
    if (i === choisie) return
    setChoisie(i)
    pousser((k) => (k === i ? 110 : 0))
    clearTimeout(attente.current)
    if (calme) return setDerriere(i)
    setClose(true)
    attente.current = window.setTimeout(() => {
      setDerriere(i)
      setClose(false)
    }, 430)
  }

  const c = cles[derriere]
  return (
    <div ref={cadre} className="trousseau">
      <div className="cles" onPointerMove={passer} role="group" aria-label="Les IA que j'utilise">
        {cles.map((k, i) => (
          <button key={k.nom} type="button" className="cle" aria-pressed={choisie === i} onClick={() => prendre(i)} style={{ "--cle": k.couleur } as React.CSSProperties}>
            <span ref={(n) => void (corps.current[i] = n)} className="cle-corps" aria-hidden="true">
              <svg viewBox="0 0 60 172" fill="currentColor">
                <path d={choisie === i ? "M30 -7v27" : "M30 2v18"} stroke="rgb(var(--encre))" strokeWidth="2.5" fill="none" />
                <path d="M26 64h8v104h-8Z" />
                <path d={DENTS[i]} />
                <circle cx="30" cy="43" r="25" fill="#fff" stroke="currentColor" strokeWidth="5" />
                <image href={k.logo} x="15" y="28" width="30" height="30" />
              </svg>
            </span>
            <span className="cle-nom">{k.nom}</span>
          </button>
        ))}
      </div>
      <div className="cle-porte" data-ouverte={(vu || !!calme) && !close} style={{ "--cle": c.couleur, "--cle-encre": c.encre } as React.CSSProperties}>
        <div className="cle-dedans" aria-live="polite">
          <img src={c.logo} alt="" width="64" height="64" />
          <strong>{c.nom}</strong>
          <p>{c.texte}</p>
        </div>
        <span className="cle-battant" aria-hidden="true">
          <svg viewBox="0 0 24 40"><path d="M12 5a7 7 0 0 0-3.4 13.1L6 35h12l-2.6-16.9A7 7 0 0 0 12 5Z" /></svg>
        </span>
      </div>
    </div>
  )
}

function Ligne({ branche: b }: { branche: Branche }) {
  const calme = useReducedMotion()
  return (
    <li className="branche" data-fusion={b.fusion}>
      <span className="branche-trace" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path className="branche-tronc" d="M20 0V100" />
        </svg>
        <motion.svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          initial={calme ? false : { clipPath: "inset(0 0 100% 0)" }}
          whileInView={{ clipPath: "inset(0 0 0% 0)" }}
          viewport={{ once: true, margin: "0px 0px -15% 0px" }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <path className="branche-part" d={b.fusion ? "M20 4C20 28 70 20 70 50S20 72 20 96" : "M20 4C20 28 70 20 70 50"} />
        </motion.svg>
        <span className="branche-point" />
      </span>
      <div className="branche-texte">
        {b.href ? (
          <a className="branche-nom lien justify-self-start" href={b.href} target="_blank" rel="noreferrer">{b.nom}</a>
        ) : (
          <span className="branche-nom">{b.nom}</span>
        )}
        <span className="max-w-[48ch] text-gris">{b.texte}</span>
        <span className="font-semibold">{b.etat}</span>
      </div>
    </li>
  )
}

/** Les outils changent : un trousseau d'IA, puis le travail sur le code des autres. */
export default function Adaptation() {
  return (
    <section id="adaptation" className="page py-24 md:py-36" aria-labelledby="titre-adaptation">
      <Titre id="titre-adaptation">Je m'adapte au monde</Titre>
      <p className="texte-l mt-6 max-w-[46ch]">
        Les outils changent sans arrêt. Je les essaie tôt, je choisis selon la tâche, et je relis tout ce qu'ils produisent. Prenez une clé.
      </p>
      <Trousseau />

      <div className="mt-28 grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
        <div>
          <h3 className="titre titre-m" style={{ "--ouverture": 80 } as React.CSSProperties}>Le code des autres</h3>
          <p className="mt-6 max-w-[44ch]">
            Je forke un projet pour le lire et le comprendre. Quand j'ai une correction, je la fais sur ma branche, puis je l'envoie en pull request.
          </p>
          <p className="mt-4 max-w-[44ch]">Une branche qui revient au tronc : c'est accepté. Une branche ouverte : j'étudie encore.</p>
          <a className="bouton mt-8 bg-encre text-mur hover:bg-lueur hover:text-[#111]" href={`${profil.github}?tab=repositories&type=fork`} target="_blank" rel="noreferrer">
            Voir mes forks
            <Arrow out />
          </a>
        </div>
        <ul className="branches">
          {branches.map((b) => <Ligne key={b.nom} branche={b} />)}
        </ul>
      </div>
    </section>
  )
}
