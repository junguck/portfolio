import * as THREE from "three"

/** Une scène de l'atelier : le moteur l'appelle, elle ne s'occupe que de son image. */
export type Contenu = {
  taille(largeur: number, hauteur: number): void
  image(temps: number, dt: number): void
  liberer(): void
}

export type Creer<T extends Contenu> = (rendu: THREE.WebGLRenderer, conteneur: HTMLElement, leger: boolean) => T

type Options = { conteneur: HTMLElement; leger: boolean; siPrete: () => void; siEchec: () => void }

/** Hauteur visible de chaque scène montée : seule la plus visible dessine. */
const presentes = new Map<symbol, number>()

const visible = (element: HTMLElement) => {
  const r = element.getBoundingClientRect()
  return Math.max(0, Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0))
}

export function demarrer<T extends Contenu>(creer: Creer<T>, { conteneur, leger, siPrete, siEchec }: Options) {
  const cle = Symbol("scene")
  const canvas = document.createElement("canvas")
  canvas.setAttribute("aria-hidden", "true")
  conteneur.prepend(canvas)
  let rendu: THREE.WebGLRenderer
  let contenu: T
  try {
    rendu = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" })
    contenu = creer(rendu, conteneur, leger)
  } catch (erreur) {
    if (import.meta.env.DEV) console.warn("Atelier :", erreur)
    canvas.remove()
    siEchec()
    return null
  }

  let dpr = Math.min(window.devicePixelRatio || 1, leger ? 2 : 1.75)
  let largeur = 0
  let hauteur = 0
  const mesurer = () => {
    largeur = conteneur.clientWidth
    hauteur = conteneur.clientHeight
    if (!largeur || !hauteur) return
    rendu.setPixelRatio(dpr)
    rendu.setSize(largeur, hauteur, false)
    contenu.taille(largeur, hauteur)
  }
  const regard = new ResizeObserver(mesurer)
  regard.observe(conteneur)
  mesurer()

  let requete = 0
  let avant = 0
  let temps = 0
  let images = 0
  let lentes = 0
  const battre = (maintenant: number) => {
    requete = requestAnimationFrame(battre)
    const vu = visible(conteneur)
    presentes.set(cle, vu)
    if (!vu || !largeur) {
      avant = 0
      return
    }
    for (const [autre, v] of presentes) if (autre !== cle && v > vu) return void (avant = 0)
    const ecoule = avant ? (maintenant - avant) / 1000 : 1 / 60
    avant = maintenant
    const dt = Math.min(ecoule, 1 / 20)
    temps += dt
    contenu.image(temps, dt)
    if (images++ === 1) siPrete()
    // Machine qui peine : on baisse la finesse plutôt que la fluidité.
    lentes = ecoule > 0.021 && ecoule < 0.2 ? lentes + 1 : Math.max(0, lentes - 1)
    if (images > 90 && lentes > 45 && dpr > 1) {
      dpr = Math.max(1, dpr - 0.35)
      lentes = 0
      mesurer()
    }
  }
  requete = requestAnimationFrame(battre)

  const perdu = (e: Event) => {
    e.preventDefault()
    siEchec()
  }
  canvas.addEventListener("webglcontextlost", perdu)

  return {
    contenu,
    arreter() {
      cancelAnimationFrame(requete)
      presentes.delete(cle)
      regard.disconnect()
      canvas.removeEventListener("webglcontextlost", perdu)
      contenu.liberer()
      rendu.dispose()
      rendu.forceContextLoss()
      canvas.remove()
    },
  }
}

/** Libère géométries, matières et textures d'un arbre. */
export function vider(racine: THREE.Object3D) {
  racine.traverse((objet) => {
    if (!(objet instanceof THREE.Mesh)) return
    ;(objet.geometry as THREE.BufferGeometry).dispose()
    const matieres = (Array.isArray(objet.material) ? objet.material : [objet.material]) as THREE.Material[]
    for (const m of [...matieres, objet.customDepthMaterial]) {
      if (!m) continue
      for (const valeur of Object.values(m)) if (valeur instanceof THREE.Texture) valeur.dispose()
      m.dispose()
    }
  })
}

export const serrer = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lisse = (a: number, b: number, v: number) => {
  const t = serrer((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const melange = (a: number, b: number, t: number) => a + (b - a) * t
/** Rapprochement régulier, quelle que soit la cadence. */
export const suivre = (v: number, cible: number, vitesse: number, dt: number) =>
  melange(v, cible, 1 - Math.exp(-vitesse * dt))

/** Ressort amorti. */
export class Ressort {
  v: number
  vitesse = 0
  raideur: number
  frein: number
  constructor(depart = 0, raideur = 120, frein = 14) {
    this.v = depart
    this.raideur = raideur
    this.frein = frein
  }
  vers(cible: number, dt: number) {
    const pas = Math.ceil(dt / 0.009)
    for (let i = 0; i < pas; i++) {
      this.vitesse += (this.raideur * (cible - this.v) - this.frein * this.vitesse) * (dt / pas)
      this.v += this.vitesse * (dt / pas)
    }
    return this.v
  }
}

/** Avancement d'un bloc épinglé : 0 quand il s'accroche, 1 quand il se décroche. */
export const progres = (section: HTMLElement) => {
  const r = section.getBoundingClientRect()
  return serrer(-r.top / Math.max(1, r.height - window.innerHeight))
}
