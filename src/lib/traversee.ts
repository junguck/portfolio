import { gsap } from "gsap"
import { allerA, calme } from "./defilement"

let enCours = false

/** Tenu par le moteur du passage : le monde affiché a-t-il fini de se préparer ? */
export const arrivee = { prete: true }

/** Dans le passage, on attend le monde d'arrivée derrière le noir, sans jamais bloquer longtemps. */
function attendreMonde() {
  const passage = document.getElementById("accueil")
  if (!passage || passage.getBoundingClientRect().bottom < window.innerHeight) return Promise.resolve()
  arrivee.prete = false
  const limite = performance.now() + 4500
  return new Promise<void>((fin) => {
    const voir = () => (arrivee.prete || performance.now() > limite ? fin() : void setTimeout(voir, 40))
    setTimeout(voir, 120)
  })
}

/** Une section lourde, au-dessus de la cible ou à sa place, est-elle encore en train d'arriver ? */
const enChemin = () =>
  [...document.querySelectorAll("[data-bientot]")].some((e) => {
    const { top, bottom } = e.getBoundingClientRect()
    return bottom > -1.2 * window.innerHeight && top < 60
  })

/** Les sections lourdes se montent à l'arrivée et poussent la page : on vise à nouveau, derrière le noir. */
function viser(y: () => number) {
  const limite = performance.now() + 2500
  let calmeDepuis = performance.now()
  return new Promise<void>((fin) => {
    const voir = () => {
      const t = performance.now()
      const vise = Math.min(y(), document.documentElement.scrollHeight - window.innerHeight)
      if (Math.abs(vise - window.scrollY) > 2) {
        allerA(vise, { immediat: true })
        calmeDepuis = t
      } else if (enChemin()) calmeDepuis = t
      if (t - calmeDepuis > 160 || t > limite) fin()
      else setTimeout(voir, 40)
    }
    voir()
  })
}

/** Change d'endroit en passant une porte : le noir se ferme, la page se déplace, la lumière s'ouvre. */
export function traverser(cible: string | (() => number)) {
  const y = () => (typeof cible === "string" ? (document.querySelector(cible)?.getBoundingClientRect().top ?? 0) + window.scrollY : cible())
  const volet = document.getElementById("volet")
  const distance = Math.abs(y() - window.scrollY) / window.innerHeight
  if (!volet || calme() || distance < 1.6) return allerA(y())
  if (enCours) return
  enCours = true
  const trajet = gsap.timeline({ onComplete: () => void (enCours = false) })
  trajet
    .set(volet, { visibility: "visible" })
    .fromTo(volet, { "--ferme": 0 }, { "--ferme": 1, duration: 0.45, ease: "power3.in" })
    .call(() => {
      allerA(y(), { immediat: true })
      trajet.pause()
      volet.dataset.attente = "oui"
      void Promise.all([attendreMonde(), viser(y)]).then(() => {
        delete volet.dataset.attente
        trajet.play()
      })
    })
    .to({}, { duration: 0.28 })
    .to(volet, { "--ferme": 0, duration: 0.7, ease: "power3.out" })
    .set(volet, { visibility: "hidden" })
}
