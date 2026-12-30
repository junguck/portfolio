import * as THREE from "three"
import { creerBulle } from "../scenes/bulle"
import { creerCadran } from "../scenes/cadran"
import { creerLettres } from "../scenes/lettres"
import { creerNuit } from "../scenes/nuit"
import { creerOuvert } from "../scenes/ouvert"
import { amortir } from "./outils"
import { creerTirage } from "./post"
import type { Cadre, Instant, Palier, Tableau } from "./types"

export type NomTableau = "ouvert" | "lettres" | "nuit" | "cadran" | "bulle"

/** Ce que la page demande d'afficher : l'affiche active, et celle qu'on aperçoit par la porte. */
export type Lecture = { actif: NomTableau; p: number; suivant?: NomTableau; pSuivant?: number }

const FABRIQUES: Record<NomTableau, (palier: Palier) => Tableau> = {
  ouvert: creerOuvert,
  lettres: creerLettres,
  nuit: creerNuit,
  cadran: creerCadran,
  bulle: creerBulle,
}

export type Moteur = Awaited<ReturnType<typeof creerMoteur>>

/** Un seul canvas pour toute la page. Les affiches se relaient ; seule celle qui est visible est calculée. */
export async function creerMoteur(canvas: HTMLCanvasElement, palier: Palier) {
  const rendu = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" })
  rendu.outputColorSpace = THREE.LinearSRGBColorSpace
  rendu.toneMapping = THREE.NoToneMapping
  rendu.setClearColor(0x000000, 1)
  rendu.info.autoReset = false

  const creerCible = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: palier === "high" ? 4 : 2 })
  const cible = creerCible()
  const cibleSuivante = creerCible()
  const tirage = creerTirage(palier === "high" ? 6 : 5)

  const tableaux = new Map<NomTableau, Tableau>()
  const obtenir = (nom: NomTableau) => {
    let t = tableaux.get(nom)
    if (!t) {
      t = FABRIQUES[nom](palier)
      tableaux.set(nom, t)
    }
    return t
  }

  const densiteMax = Math.min(window.devicePixelRatio || 1, palier === "high" ? 1.75 : 1.5)
  let densite = densiteMax
  const cadre: Cadre = { l: 1, h: 1, pl: 1, ph: 1, ratio: 1, portrait: false }

  const tailler = () => {
    const l = canvas.clientWidth || window.innerWidth
    const h = canvas.clientHeight || window.innerHeight
    const pl = Math.round(l * densite)
    const ph = Math.round(h * densite)
    if (pl === cadre.pl && ph === cadre.ph && l === cadre.l) return
    Object.assign(cadre, { l, h, pl, ph, ratio: l / h, portrait: l / h < 0.9 })
    rendu.setPixelRatio(1)
    rendu.setSize(pl, ph, false)
    cible.setSize(pl, ph)
    cibleSuivante.setSize(pl, ph)
    tirage.tailler(pl, ph)
  }
  tailler()

  // Pointeur : souris, doigt ou inclinaison du téléphone
  const brut = { x: 0, y: 0, dernier: -10, touche: false }
  const instant: Instant = { temps: 0, dt: 0.016, cadre, souris: { x: 0.35, y: 0, vif: 0, touche: false } }
  const viser = (x: number, y: number, touche: boolean) => {
    brut.x = (x / window.innerWidth) * 2 - 1
    brut.y = 1 - (y / window.innerHeight) * 2
    brut.touche = touche
    brut.dernier = instant.temps
  }
  const surPointeur = (e: PointerEvent) => viser(e.clientX, e.clientY, e.pointerType !== "mouse")
  const surInclinaison = (e: DeviceOrientationEvent) => {
    if (e.gamma === null || brut.touche) return
    const g = Math.max(-28, Math.min(28, e.gamma)) / 28
    if (Math.abs(g - brut.x) < 0.02) return
    brut.x = g
    brut.dernier = instant.temps
  }
  window.addEventListener("pointermove", surPointeur, { passive: true })
  window.addEventListener("pointerdown", surPointeur, { passive: true })
  window.addEventListener("deviceorientation", surInclinaison)
  const observateur = new ResizeObserver(tailler)
  observateur.observe(canvas)

  // Résolution adaptative : si la machine peine, on rend un peu moins de pixels.
  let moyenne = 1 / 60
  let depuis = 0
  const surveiller = (dt: number) => {
    if (dt > 0.2) return
    moyenne = amortir(moyenne, dt, 1.4, dt)
    depuis += dt
    if (depuis < 2.5) return
    if (moyenne > 1 / 50 && densite > 0.75) {
      densite = Math.max(0.75, densite * 0.84)
      depuis = 0
      moyenne = 1 / 60
      tailler()
    }
  }

  let precedent = -1
  const debug = { figer: null as Lecture | null }

  const dessiner = (ms: number, lecture: Lecture | null) => {
    const temps = ms / 1000
    const dt = precedent < 0 ? 0.016 : temps - precedent
    precedent = temps
    if (!lecture && !debug.figer) return
    const l = debug.figer ?? lecture!
    surveiller(dt)

    instant.temps = temps
    instant.dt = Math.min(dt, 0.05)
    const s = instant.souris
    s.x = amortir(s.x, brut.x, 9, instant.dt)
    s.y = amortir(s.y, brut.y, 9, instant.dt)
    s.touche = brut.touche
    s.vif = amortir(s.vif, temps - brut.dernier < (brut.touche ? 1.6 : 4) ? 1 : 0, temps - brut.dernier < 4 ? 6 : 1.2, instant.dt)

    const actif = obtenir(l.actif)
    rendu.info.reset()
    if (l.suivant && actif.portail) {
      const suivant = obtenir(l.suivant)
      suivant.maj(l.pSuivant ?? 0, instant)
      rendu.setRenderTarget(cibleSuivante)
      rendu.render(suivant.scene, suivant.camera)
      actif.portail.texture = cibleSuivante.texture
    } else if (actif.portail) actif.portail.texture = null

    actif.maj(l.p, instant)
    rendu.setRenderTarget(cible)
    rendu.render(actif.scene, actif.camera)
    tirage.tirer(rendu, cible, 0.1 * actif.halo, temps, 1)
  }

  const moteur = {
    dessiner,
    obtenir,
    debug,
    rendu,
    /** Compile les matières d'une affiche en avance, sans bloquer la page. */
    async preparer(nom: NomTableau) {
      const t = obtenir(nom)
      rendu.setRenderTarget(cible)
      await rendu.compileAsync(t.scene, t.camera)
    },
    get densite() {
      return densite
    },
    liberer() {
      window.removeEventListener("pointermove", surPointeur)
      window.removeEventListener("pointerdown", surPointeur)
      window.removeEventListener("deviceorientation", surInclinaison)
      observateur.disconnect()
      for (const t of tableaux.values()) t.liberer()
      tableaux.clear()
      tirage.liberer()
      cible.dispose()
      cibleSuivante.dispose()
      rendu.dispose()
    },
  }
  await moteur.preparer("ouvert")
  return moteur
}
