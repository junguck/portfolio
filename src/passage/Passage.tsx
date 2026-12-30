import { startTransition, useCallback, useEffect, useRef, useState } from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import * as THREE from "three"
import { profil } from "../data/profil"
import { mondes, shun, type MondeId } from "../data/projets"
import { traverser } from "../lib/traversee"
import Arrow from "../ui/Arrow"
import { auMomentDouvrir } from "../accueil/entree"
import { precharger } from "../worlds/registre"
import { reglerMoteur } from "../worlds/rendu"
import TexteMonde from "../worlds/TexteMonde"
import { etapes, HAUTEUR, positionDepuis } from "./etapes"
import Moteur from "./Moteur"
import Portes from "./Portes"

/** Ajuste la finesse de l'image : budget de pixels, puis baisse si la machine ne suit pas. */
function Finesse({ tier }: { tier: "high" | "low" }) {
  const size = useThree((s) => s.size)
  const setDpr = useThree((s) => s.setDpr)
  const etat = useRef({ facteur: 1, somme: 0, n: 0 })
  const regler = useCallback(() => {
    const budget = tier === "high" ? 2.5e6 : 0.95e6
    const base = Math.min(window.devicePixelRatio, tier === "high" ? 1.75 : 1.6, Math.sqrt(budget / (size.width * size.height)))
    setDpr(Math.max(0.6, base * etat.current.facteur))
  }, [setDpr, size.width, size.height, tier])
  useEffect(regler, [regler])
  useFrame((_, delta) => {
    const e = etat.current
    if (delta > 0.12) return // pause ou compilation : ne compte pas
    e.somme += delta
    if (++e.n < 90) return
    const moyenne = e.somme / e.n
    e.somme = e.n = 0
    if (moyenne > 0.024 && e.facteur > 0.55) {
      e.facteur *= 0.84
      regler()
    }
  })
  return null
}

type Etat = { index: number; texte: boolean }

export default function Passage({ tier, onProjet }: { tier: "high" | "low"; onProjet: (id: string) => void }) {
  const section = useRef<HTMLElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const position = useRef(0)
  const dernier = useRef<Etat & { cle: string }>({ index: 0, texte: true, cle: "" })
  const [etat, setEtat] = useState<Etat>({ index: 0, texte: true })
  const [montees, setMontees] = useState<number[]>([0])
  const [visible, setVisible] = useState(true)
  const [entre, setEntre] = useState(false)
  const entreRef = useRef(false)

  const unite = useCallback(() => (section.current?.offsetHeight ?? 1) / HAUTEUR, [])
  const vers = useCallback((ecrans: number) => (section.current?.offsetTop ?? 0) + ecrans * unite(), [unite])

  useEffect(() => {
    const lire = () => {
      position.current = positionDepuis((window.scrollY - (section.current?.offsetTop ?? 0)) / unite())
    }
    lire()
    window.addEventListener("scroll", lire, { passive: true })
    window.addEventListener("resize", lire)
    const vue = new IntersectionObserver(([e]) => setVisible(e.isIntersecting))
    if (section.current) vue.observe(section.current)
    return () => {
      window.removeEventListener("scroll", lire)
      window.removeEventListener("resize", lire)
      vue.disconnect()
    }
  }, [unite])

  // Le premier monde se prépare une fois l'entrée jouée.
  useEffect(() => {
    let minuterie = 0
    const arreter = auMomentDouvrir(() => {
      minuterie = window.setTimeout(() => {
        entreRef.current = true
        setEntre(true)
      }, 350)
    })
    return () => {
      arreter()
      clearTimeout(minuterie)
    }
  }, [])

  const onEtat = useCallback((index: number, f: number) => {
    const d = dernier.current
    const id = etapes[index].id
    const texte = id === "accueil" ? f < 0.07 : id === "shun" ? f > 0.05 : f > 0.04 && f < 0.6
    if (index !== d.index || texte !== d.texte) {
      d.index = index
      d.texte = texte
      setEtat({ index, texte })
    }
    const liste = [index]
    if (index > 0 && f < 0.3) liste.unshift(index - 1)
    if (index + 1 < etapes.length && (index > 0 || entreRef.current)) liste.push(index + 1)
    const cle = liste.join()
    if (cle !== d.cle) {
      d.cle = cle
      startTransition(() => setMontees(liste))
      const apres = etapes[index + 2]?.id
      if (apres && (mondes as readonly string[]).includes(apres)) precharger(apres as MondeId)
    }
  }, [])

  const id = etapes[etat.index].id
  return (
    <section ref={section} id="accueil" aria-label="Accueil et projets phares" style={{ height: `${HAUTEUR * 100}svh` }}>
      <div ref={scene} className="passage-scene">
        <Canvas
          flat
          shadows={{ type: THREE.PCFShadowMap }}
          frameloop={visible ? "always" : "never"}
          eventSource={scene as React.RefObject<HTMLElement>}
          eventPrefix="client"
          gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
          onCreated={({ gl }) => reglerMoteur(gl)}
          style={{ position: "absolute", inset: 0 }}
          aria-hidden="true"
        >
          <Finesse tier={tier} />
          <Moteur position={position} montees={montees} tier={tier} onEtat={onEtat} />
        </Canvas>

        <div className="passage-cadre">
          <div className="accueil-texte" data-ouvert={entre && id === "accueil" && etat.texte} inert={!(id === "accueil" && etat.texte)}>
            <h1 className="sr-only">{profil.nom}, {profil.metier}</h1>
            <div className="accueil-gauche">
              <p className="text-[clamp(1.5rem,2.15vw,2.3rem)] font-semibold leading-[1.12]">
                Développeur et créatif numérique à Yaoundé.
              </p>
              <p className="mt-4">Sites, IA, jeux, scènes 3D. Derrière chaque porte, un projet.</p>
            </div>
            <div className="accueil-droite text-right">
              <p>{profil.disponibilite}</p>
              <button type="button" className="lien mt-3 min-h-11 font-semibold" onClick={() => traverser("#projets")}>
                Voir tous les projets
              </button>
            </div>
            <p className="accueil-bas text-[1.05rem] font-semibold leading-snug">
              Développeur et créatif numérique, Yaoundé.
            </p>
          </div>

          {mondes.map((m) => (
            <TexteMonde key={m} id={m} ouvert={id === m && etat.texte} onEtude={() => onProjet(m)} />
          ))}

          <div className="shun-texte text-[#111]" data-ouvert={id === "shun" && etat.texte} inert={!(id === "shun" && etat.texte)}>
            <div className="page absolute inset-x-0 bottom-[7svh] flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
              <p className="max-w-[24ch] text-[clamp(1.6rem,3.1vw,3.2rem)] font-semibold leading-[1.08]">
                Shun est une entreprise de Yaoundé. J'y développe Essenza, Libert et Jball-poll.
              </p>
              <a href={shun.href} className="bouton bg-[#111] text-white hover:bg-white hover:text-[#111]">
                Entrer chez Shun
                <Arrow />
              </a>
            </div>
          </div>
        </div>
        <Portes index={etat.index} vers={vers} />
      </div>
    </section>
  )
}

