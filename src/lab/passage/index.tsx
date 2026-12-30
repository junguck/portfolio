import lottie, { type AnimationItem } from "lottie-web/build/player/lottie_light"
import { creerBoucle } from "../outils/boucle"
import type { Monter } from "../outils/contrat"
import { suivrePointeur } from "../outils/pointeur"
import { creerReglette } from "../outils/reglette"
import { toile } from "../outils/toile"
import { animation, DUREE } from "./animation"

const monter: Monter = (hote, { calme, nuit }) => {
  const scene = document.createElement("div")
  scene.className = "labo-plein"
  hote.append(scene)
  let film: AnimationItem
  let image = calme ? 132 : 0
  let visee = image
  /** Tant que personne ne touche, le temps coule tout seul. */
  let libre = true

  const charger = (deNuit: boolean) => {
    film?.destroy()
    film = lottie.loadAnimation({
      container: scene,
      renderer: "svg",
      loop: false,
      autoplay: false,
      animationData: animation(deNuit),
      rendererSettings: { preserveAspectRatio: "xMidYMid slice" },
    })
    film.goToAndStop(image, true)
  }
  const tirer = (t: number) => {
    libre = false
    visee = t * (DUREE - 1)
    if (calme) {
      image = visee
      film.goToAndStop(image, true)
    }
  }

  charger(nuit)
  const reglette = creerReglette(hote, "Avancer ou reculer dans le temps", [], tirer)
  reglette.placer(image / DUREE)

  let pause = 0
  const boucle = creerBoucle((dt) => {
    if (libre) {
      visee += dt * 60
      if (visee >= DUREE - 1) {
        visee = DUREE - 1
        pause += dt
        if (pause > 1.2) visee = image = pause = 0
      }
      image = visee
    } else image += (visee - image) * (1 - Math.exp(-9 * dt))
    film.goToAndStop(image, true)
    reglette.placer(image / (DUREE - 1))
  })

  const oublier = suivrePointeur(hote, {
    bouger(p) {
      if (p.tactile && !p.presse) return
      tirer(p.x)
      if (calme) reglette.placer(p.x)
    },
    // Quand le visiteur s'en va, le film reprend où il en est.
    quitter: () => (libre = true),
  })

  return {
    reprendre: () => !calme && boucle.demarrer(),
    suspendre: boucle.arreter,
    eclairer: charger,
    detruire() {
      boucle.arreter()
      oublier()
      film.destroy()
      scene.remove()
    },
  }
}

const Passage = toile(monter, "Passage. Flèches gauche et droite pour avancer dans le temps.")
export default Passage
