import * as THREE from "three"
import { media, mediaUrl } from "../../data/media"
import { REALISATIONS } from "../contenu"
import { poserCamera } from "../moteur/camera"
import { creerTrajet, lisser, melanger, tendre, type Plan, type Ressort } from "../moteur/outils"
import { creerPorte, type Boite, type Porte } from "../moteur/porte"
import type { Palier, Tableau } from "../moteur/types"

/** Où se tient chaque porte dans la nuit, et d'où on la regarde (repère de la porte). */
type Halte = {
  lieu: [number, number, number]
  /** Orientation du bloc, en radians. */
  cap: number
  /** Caméra à l'arrêt (x, hauteur, recul) puis point visé, écran large. */
  oeil: [number, number, number]
  vers: [number, number, number]
  fov: number
  dx: number
  dy?: number
}

const HALTES: Halte[] = [
  { lieu: [0, 0, 0], cap: 0, oeil: [0.3, 1.5, 7.4], vers: [0, 1.62, 0], fov: 34, dx: 0.42 },
  { lieu: [11, 0, -6], cap: -0.5, oeil: [2.7, 1.7, 6.6], vers: [0, 1.6, 0], fov: 36, dx: -0.42 },
  { lieu: [17, 0, 7], cap: -1.5, oeil: [-2.6, 0.55, 6.2], vers: [0, 1.75, 0], fov: 38, dx: 0.42, dy: -0.04 },
  { lieu: [5, 0, 18], cap: -2.8, oeil: [-1.6, 1.3, 8.6], vers: [0, 1.6, 0], fov: 32, dx: 0.48, dy: -0.02 },
]

const BOITES: Boite[] = [
  { c: [-3.6, 6.4, 9], u: [2.6, 0, 0.8], v: [0, 1.5, -1.2], couleur: "#cdd6ff", force: 1, flou: 2 },
  { c: [0, 6.8, 1.2], u: [3.4, 0, 0], v: [0, 0, -2], couleur: "#ffffff", force: 7, flou: 0.8 },
  { c: [-6, 2.4, 2], u: [0, 0, 2.6], v: [0, 3, 0], couleur: "#e4e9ff", force: 3.4, flou: 0.8 },
  { c: [6, 2, 2], u: [0, 0, -1.8], v: [0, 2.2, 0], couleur: "#dfe6ff", force: 1.6, flou: 0.8 },
]

const NOMBRE = HALTES.length

/** Entre les affiches : la nuit, quatre portes. Chacune s'ouvre sur un projet ; la dernière attend le tien. */
export function creerNuit(palier: Palier): Tableau {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0, 0, 0)
  const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 160)
  const chargeur = new THREE.TextureLoader()
  const textures: THREE.Texture[] = []
  let vivant = true

  const portes: Porte[] = HALTES.map((h, i) => {
    const projet = REALISATIONS[i]
    const derniere = !projet
    const porte = creerPorte({
      palier,
      boites: BOITES,
      rayon: derniere ? 0.6 : 0.98,
      hautArche: derniere ? 2.82 : 3.1,
      demiLargeur: derniere ? 1 : 1.36,
      hauteur: derniere ? 3.25 : 3.6,
      nappe: 0.02,
      nappeLargeur: 3.4,
      tapis: [8, 9],
      teinteSol: derniere ? undefined : [1, 1, 1],
      albedoSol: derniere ? undefined : 0.75,
      refletSol: derniere ? undefined : 1.7,
      degrade: projet ? [[0, projet.lumiere], [1, projet.fond]] : undefined,
    })
    porte.groupe.position.set(...h.lieu)
    porte.groupe.rotation.y = h.cap
    porte.groupe.updateMatrixWorld(true)
    scene.add(porte.groupe)

    const id = projet?.images.find((x) => media[x])
    if (id)
      chargeur.load(mediaUrl(id, 960), (t) => {
        if (!vivant) return t.dispose()
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 8
        t.minFilter = THREE.LinearMipmapLinearFilter
        textures.push(t)
        porte.poserImage(t, 1.15)
      })
    return porte
  })

  // Le trajet se construit à partir des haltes : un temps d'arrêt avec une lente avancée, puis un arc.
  const v = new THREE.Vector3()
  const enMonde = (i: number, x: number, y: number, z: number): [number, number, number] => {
    v.set(x, y, z).applyMatrix4(portes[i].groupe.matrixWorld)
    return [v.x, v.y, v.z]
  }
  const composer = (portrait: boolean) => {
    const plans: Plan[] = []
    HALTES.forEach((h, i) => {
      const derniere = i === NOMBRE - 1
      const recul = portrait ? (derniere ? 1.55 : 1.78) : 1
      const plan = (p: number, k: number): Plan => ({
        p,
        pos: enMonde(i, h.oeil[0] * k * (portrait ? 0.6 : 1), h.oeil[1], h.oeil[2] * k * recul),
        vers: enMonde(i, ...h.vers),
        fov: h.fov,
        dx: portrait ? 0 : h.dx,
        dy: portrait ? (derniere ? -0.16 : 0.42) : (h.dy ?? 0),
      })
      if (i === 0) {
        plans.push({ ...plan(-0.25, 1), pos: enMonde(0, 1.6, 1.6, 26), dx: 0, dy: 0 })
        plans.push({ ...plan(0, 1), pos: enMonde(0, 1.2, 1.6, 15), dx: portrait ? 0 : 0.2, dy: 0 })
      }
      plans.push(plan((i + 0.3) / NOMBRE, 1.06))
      if (!derniere) plans.push(plan((i + 0.74) / NOMBRE, 0.94))
      else {
        plans.push(plan((i + 0.56) / NOMBRE, 0.98))
        plans.push({ p: (i + 0.82) / NOMBRE, pos: enMonde(i, 0.05, 1.32, 2.4), vers: enMonde(i, 0, 1.36, -1), fov: 34 })
        plans.push({ p: 1, pos: enMonde(i, 0, 1.25, -0.32), vers: enMonde(i, 0, 1.3, -4), fov: 40 })
      }
    })
    return creerTrajet(plans)
  }
  const trajets = { large: composer(false), haut: composer(true) }
  const angles: Ressort[] = HALTES.map(() => ({ x: 0.05, v: 0 }))

  return {
    scene,
    camera,
    halo: 0.9,
    maj(p, { cadre, souris, temps, dt }) {
      const s = (cadre.portrait ? trajets.haut : trajets.large)(p)
      const q = p * NOMBRE
      const proche = 1 - lisser(NOMBRE - 0.45, NOMBRE - 0.2, q)
      s[0] += souris.x * 0.3 * proche
      s[1] += souris.y * 0.14 * proche
      poserCamera(camera, s, cadre)

      portes.forEach((porte, i) => {
        const local = q - i
        porte.groupe.visible = Math.abs(local - 0.5) < 2.1
        if (!porte.groupe.visible) return
        let voulu: number
        if (i < NOMBRE - 1) {
          const ouverte = lisser(-0.02, 0.34, local) * (1 - lisser(0.86, 1.12, local))
          voulu = melanger(0.09, 1.98 + souris.x * 0.1, ouverte)
        } else {
          const { rayon } = porte.dimensions
          const c = v.set(-rayon, 1.3, 0).applyMatrix4(porte.groupe.matrixWorld).project(camera).x
          const b = v.set(rayon, 1.3, 0).applyMatrix4(porte.groupe.matrixWorld).project(camera).x
          const suivi = Math.acos(Math.min(0.97, Math.max(-0.3, (souris.x - c) / (b - c))))
          const repos = 0.26 + Math.sin(temps * 0.7) * 0.07
          voulu = melanger(melanger(repos, suivi, souris.vif * lisser(0.1, 0.3, local)), 2.05, lisser(0.52, 0.72, local))
        }
        tendre(angles[i], voulu, 22, 7.4, dt)
        porte.maj(Math.max(0.02, angles[i].x), camera)
      })
    },
    liberer() {
      vivant = false
      for (const porte of portes) porte.liberer()
      for (const t of textures) t.dispose()
    },
  }
}
