import { createRafDriver, getProject, types } from "@theatre/core"
import { creerBoucle } from "../outils/boucle"
import type { Experience, Monter } from "../outils/contrat"
import { suivrePointeur } from "../outils/pointeur"
import { creerReglette } from "../outils/reglette"
import { toile } from "../outils/toile"
import { dessiner, tracer, type Etat } from "./dessin"
import partition from "./partition.json"

/** Theatre garde ses projets en mémoire sous leur nom : on le crée une fois, avec le module. */
const projet = getProject("Labo, dominos", { state: partition })
const feuille = projet.sheet("Chute")
const { sequence } = feuille
const pistes = partition.sheetsById.Chute.sequence.tracksByObject
const DUREE = partition.sheetsById.Chute.sequence.length
const NOMBRE = Object.keys(pistes).filter((nom) => nom.startsWith("Domino")).length

const nombre = types.number(0, { range: [-0.2, 1.2] })
const dominos = Array.from({ length: NOMBRE }, (_, i) => feuille.object(`Domino ${i + 1}`, { chute: nombre }))
const porte = feuille.object("Porte", { ouverture: nombre })
const lumiere = feuille.object("Lumière", { force: nombre })
const places = tracer(NOMBRE)

type Chute = Experience & { rejouer(): void }

const monter: Monter<Chute> = async (hote, { calme, nuit }) => {
  await projet.ready
  const canvas = document.createElement("canvas")
  const c = canvas.getContext("2d")
  if (!c) throw new Error("Canvas 2D absent")
  hote.append(canvas)
  let sombre = nuit
  let sale = true
  let derniere = -1
  // Theatre avance avec notre boucle : hors de l'écran, sa ligne de temps s'arrête aussi.
  const pilote = createRafDriver({ name: "labo" })

  const tailler = () => {
    const d = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(hote.clientWidth * d)
    canvas.height = Math.round(hote.clientHeight * d)
    sale = true
  }
  const peindre = () => {
    if (!sale && sequence.position === derniere) return
    sale = false
    derniere = sequence.position
    const etat: Etat = { chutes: dominos.map((d) => d.value.chute), ouverture: porte.value.ouverture, lumiere: lumiere.value.force }
    dessiner(c, canvas.width, canvas.height, places, etat, sombre)
    reglette.placer(derniere / DUREE)
  }
  const aller = (t: number) => {
    sequence.pause()
    sequence.position = Math.min(1, Math.max(0, t)) * DUREE
    if (calme) peindre()
  }
  const reperes = Object.values(pistes).map((piste) => Object.values(piste.trackData)[0].keyframes[0].position / DUREE)
  const reglette = creerReglette(hote, "Ligne de temps de la chute", reperes, aller)

  let depart = { x: 0, t: 0 }
  const oublier = suivrePointeur(hote, {
    appuyer: (p) => (depart = { x: p.x, t: sequence.position / DUREE }),
    bouger(p) {
      if (p.presse && Math.abs(p.x - depart.x) > 0.01) aller(depart.t + (p.x - depart.x) * 1.1)
    },
    toucher: () => rejouer(),
  })
  const rejouer = () => {
    if (calme) return aller(sequence.position > DUREE / 2 ? 0 : 1)
    sequence.position = 0
    void sequence.play({ rafDriver: pilote })
  }
  const boucle = creerBoucle((_, temps) => {
    pilote.tick(temps * 1000)
    peindre()
  })

  sequence.position = calme ? DUREE * 0.52 : 0
  tailler()
  peindre()
  let premiere = true
  return {
    reprendre() {
      if (calme) return
      boucle.demarrer()
      if (premiere) rejouer()
      premiere = false
    },
    suspendre: boucle.arreter,
    redimensionner() {
      tailler()
      peindre()
    },
    eclairer(n) {
      sombre = n
      sale = true
      peindre()
    },
    rejouer,
    detruire() {
      boucle.arreter()
      sequence.pause()
      oublier()
      canvas.width = canvas.height = 0
      canvas.remove()
    },
  }
}

const Dominos = toile(monter, "Dominos. Espace pour relancer la chute.", [{ nom: "Relancer", agir: (chute) => chute.rejouer() }])
export default Dominos
