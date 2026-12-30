import { animate, drag, type AnimationPlaybackControls } from "motion"
import { GLYPHS, layoutWord } from "../../ui/glyphs"
import type { Experience, Monter } from "../outils/contrat"
import { toile } from "../outils/toile"

const LIGNES = [["bryan", "jun guck"], ["bryan", "jun", "guck"]]
/** Hauteur d'une ligne et relief des blocs, en unités de l'alphabet. */
const LIGNE = 900
const RELIEF = 62
const COUCHES = 10

type Jeu = Experience & { ranger(): void; lancer(): void }
const auHasard = (a: number, b: number) => a + Math.random() * (b - a)

const monter: Monter<Jeu> = (hote, { calme }) => {
  const scene = document.createElement("div")
  scene.className = "labo-plein labo-lettres"
  scene.setAttribute("role", "img")
  scene.setAttribute("aria-label", "bryan jun guck")
  hote.append(scene)

  const texte = LIGNES[0].join(" ").replaceAll(" ", "")
  const blocs = [...texte].map((lettre) => {
    const { w, d } = GLYPHS[lettre]
    const bloc = document.createElement("div")
    bloc.className = "labo-lettre"
    // L'épaisseur : la même lettre, répétée en biais, de la plus profonde à la face.
    const cote = Array.from({ length: COUCHES }, (_, k) => {
      const r = (RELIEF * (COUCHES - k)) / COUCHES
      return `<path d="${d}" transform="translate(${r} ${r})" fill="${k < 2 ? "#5a1702" : "#3a1005"}"/>`
    }).join("")
    bloc.innerHTML = `<svg viewBox="0 -690 ${w} 890" fill-rule="evenodd">${cote}<path d="${d}" fill="#141012"/></svg>`
    scene.append(bloc)
    return { bloc, w }
  })

  const ranges = blocs.map(() => ({ x: 0, y: 0 }))
  let echelle = 1
  const disposer = () => {
    const l = hote.clientWidth
    const h = hote.clientHeight
    const essais = LIGNES.map((lignes) => {
      const large = Math.max(...lignes.map((mot) => layoutWord(mot).width)) + RELIEF
      const haut = lignes.length * LIGNE
      return { lignes, haut, e: Math.min((l * 0.86) / large, (h * 0.74) / haut) }
    })
    const { lignes, haut, e } = essais.sort((a, b) => b.e - a.e)[0]
    echelle = e
    let n = 0
    lignes.forEach((mot, rang) => {
      for (const { x } of layoutWord(mot).letters) {
        const { bloc, w } = blocs[n]
        ranges[n] = { x: l * 0.07 + x * e, y: (h - haut * e) * 0.4 + rang * LIGNE * e }
        bloc.style.width = `${w * e}px`
        bloc.style.left = `${ranges[n].x}px`
        bloc.style.top = `${ranges[n].y}px`
        n++
      }
    })
  }

  let couche = 1
  let mouvements: AnimationPlaybackControls[] = []
  const aller = (n: number, vers: { x: number; y: number; rotate: number }, delay: number) => {
    const ressort = { type: "spring", stiffness: 210, damping: 17, mass: 0.9, delay } as const
    mouvements.push(animate(blocs[n].bloc, vers, calme ? { duration: 0 } : ressort))
  }
  const ranger = () => {
    mouvements = []
    blocs.forEach((_, n) => aller(n, { x: 0, y: 0, rotate: 0 }, n * 0.035))
  }
  /** Une case au hasard pour chaque lettre : dispersées, jamais entassées. */
  const cases = () => blocs.map((_, n) => n).sort(() => Math.random() - 0.5)
  const eparpille = (n: number, place: number) => {
    const colonnes = hote.clientWidth > hote.clientHeight ? 4 : 3
    const rangees = blocs.length / colonnes
    const l = hote.clientWidth - blocs[n].w * echelle
    const h = hote.clientHeight - LIGNE * echelle
    const x = ((place % colonnes) + auHasard(0.15, 0.85)) / colonnes
    const y = (Math.floor(place / colonnes) + auHasard(0.1, 0.9)) / rangees
    return { x: x * l - ranges[n].x, y: y * h - ranges[n].y, rotate: auHasard(-60, 60) }
  }
  const lancer = () => {
    mouvements = []
    cases().forEach((place, n) => aller(n, eparpille(n, place), Math.random() * 0.12))
  }

  disposer()
  const lacher = blocs.map(({ bloc }) =>
    drag(bloc, {
      constraints: scene,
      elastic: 0.22,
      momentum: !calme,
      transition: { power: 0.45, timeConstant: 260, bounceStiffness: 240, bounceDamping: 15 },
      onStart() {
        bloc.style.zIndex = String(++couche)
        animate(bloc, { scale: 1.08 }, { type: "spring", stiffness: 420, damping: 22 })
      },
      // La lettre se penche dans le sens où on la tire, et retombe comme on l'a lancée.
      onMove: (_, info) => void (!calme && animate(bloc, { rotate: Math.max(-34, Math.min(34, info.velocity.x * 0.03)) }, { type: "spring", stiffness: 160, damping: 16 })),
      onEnd(_, info) {
        animate(bloc, { scale: 1, rotate: calme ? 0 : Math.max(-80, Math.min(80, info.velocity.x * 0.045)) }, { type: "spring", stiffness: 90, damping: 13 })
      },
    }),
  )

  if (!calme) cases().forEach((place, n) => animate(blocs[n].bloc, eparpille(n, place), { duration: 0 }))
  let premiere = true
  return {
    reprendre() {
      if (premiere) ranger()
      premiere = false
    },
    suspendre: () => mouvements.forEach((m) => m.complete()),
    redimensionner() {
      disposer()
      ranger()
    },
    ranger,
    lancer,
    detruire() {
      mouvements.forEach((m) => m.stop())
      lacher.forEach((arreter) => arreter())
      scene.remove()
    },
  }
}

const Lettres = toile(monter, "Lettres. Deux boutons permettent de les lancer et de les ranger.", [
  { nom: "Tout lancer", agir: (jeu) => jeu.lancer() },
  { nom: "Ranger", agir: (jeu) => jeu.ranger() },
])
export default Lettres
