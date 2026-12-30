import { useEffect, useRef, useState } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import * as THREE from "three"
import { compiler } from "../rendu"
import type { WorldProps } from "../types"
import { enregistrer, lire } from "./bande"
import { creerBilles } from "./billes"
import { carteChiffres, carteEclair, carteGrain, creerOmbres } from "./cartes"
import { creerDecor } from "./decor"
import { creerUniformes } from "./lumiere"
import { NB, tirage } from "./physique"
import { CASSE, courbe, horloges, LUMIERES, PLANS_HAUT, PLANS_LARGE } from "./recit"
import { creerSalle } from "./salle"

/** Temps de pose de l'appareil, en secondes de jeu : fixe la longueur du flou de bougé. */
const POSE = 1 / 330

/** Construit le monde par petites étapes, une par image. */
function* creerMonde(gl: THREE.WebGLRenderer, haut: boolean, portrait: boolean) {
  const U = creerUniformes()
  const bande = yield* enregistrer(CASSE, portrait ? 3.1 : 5)
  yield
  const eclair = carteEclair()
  yield
  const grain = carteGrain(gl, haut ? 1024 : 512)
  const ombres = creerOmbres(U, haut)
  U.uEclair.value = eclair
  U.uGrain.value = grain.texture
  U.uOmbre.value = ombres.texture
  let vivant = true
  void carteChiffres(gl, haut ? 512 : 256).then((t) => {
    if (vivant) U.uChiffres.value = t
    else t.dispose()
  })

  yield
  const billes = creerBilles(U, haut)
  const decor = yield* creerDecor(U, haut)
  const salle = creerSalle(U, haut)
  const racine = new THREE.Group()
  racine.add(salle.groupe, decor.groupe, billes.maille)

  // Pose de départ : les numéros nous regardent, chacun un peu de travers, la 8 bien droite.
  const alea = tirage(21)
  const depart = Array.from({ length: NB }, (_, i) => {
    const k = i === 8 ? 0 : 1
    const e = new THREE.Euler((alea() - 0.5) * 0.9 * k, (alea() - 0.5) * 1.1 * k, (alea() - 0.5) * 1.0 * k)
    const face = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2)
    return new THREE.Quaternion().setFromEuler(e).multiply(face)
  })

  const pos = new Float32Array(NB * 3)
  const vit = new Float32Array(NB * 3)
  const rot = new Float32Array(NB * 4)
  lire(bande, bande.impact + 0.004, 0, pos, vit, rot)
  salle.uCraie.value.set(pos[0] * 0.5, 0.9, pos[2] + 0.9, 0)
  U.uOnde.value.set(pos[0] * 0.5, pos[2] + 0.9, 0, 0)

  const heures = horloges(bande)
  const plans = portrait ? PLANS_HAUT : PLANS_LARGE
  const q = new THREE.Quaternion()
  const regard = new THREE.Vector3()
  const cadre = new THREE.Quaternion()
  const euler = new THREE.Euler(0, 0, 0, "YXZ")
  const matrice = new THREE.Matrix4()
  const vertical = new THREE.Vector3(0, 1, 0)

  return {
    racine,
    /** Compile les nuanceurs en parallèle, pour une cible HDR comme celle du moteur. */
    preparer(camera: THREE.Camera) {
      return compiler(gl, racine, camera, ombres.cible)
    },
    maj(camera: THREE.PerspectiveCamera, p: number, temps: number, pointeur: THREE.Vector2, vitesse: number, pixels: number, aspect: number) {
      const t = courbe(heures.toutes, p, 1)
      const t8 = courbe(heures.huit, p, 1)
      const plan = (k: number) => courbe(plans, p, k)
      const lampe = (k: number) => courbe(LUMIERES, p, k)
      for (let i = 0; i < NB; i++) {
        lire(bande, i === 8 ? t8 : t, i, pos, vit, rot)
        const a = i * 3
        U.uBille.value[i].set(pos[a], pos[a + 1], pos[a + 2], pos[a + 1] > -6.6 ? 1 : 0)
        q.set(rot[i * 4], rot[i * 4 + 1], rot[i * 4 + 2], rot[i * 4 + 3]).multiply(depart[i])
        U.uTour.value[i].set(q.x, q.y, q.z, q.w)
      }

      // Caméra : plan du récit, respiration lente, léger regard vers le pointeur.
      const souffle = Math.sin(temps * 0.42) * 0.05
      camera.position.set(
        plan(1) + pointeur.x * 0.55 + Math.sin(temps * 0.31) * 0.06,
        Math.max(1.3, plan(2) + pointeur.y * 0.3 + souffle),
        plan(3) - vitesse * 0.25,
      )
      const suivi = plan(10)
      regard.set(
        THREE.MathUtils.lerp(plan(4), pos[24], suivi),
        THREE.MathUtils.lerp(plan(5), Math.max(pos[25], 0.3), suivi),
        THREE.MathUtils.lerp(plan(6), pos[26], suivi),
      )
      camera.fov = plan(9)
      camera.near = 0.15
      camera.far = 700
      const demi = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      matrice.lookAt(camera.position, regard, vertical)
      camera.quaternion.setFromRotationMatrix(matrice)
      euler.set(-Math.atan(plan(8) * demi), Math.atan(plan(7) * demi * aspect), 0)
      camera.quaternion.multiply(cadre.setFromEuler(euler))
      camera.updateMatrixWorld()

      U.uPixel.value = (2 * demi) / pixels
      U.uOptique.value.set(haut ? 0.075 : 0.06, plan(11))
      for (let i = 0; i < NB; i++) {
        const a = i * 3
        const b = U.uBille.value[i]
        const d = Math.hypot(b.x - camera.position.x, b.y - camera.position.y, b.z - camera.position.z)
        const pose = i === 8 ? POSE * (1 - 0.6 * suivi) : POSE
        const flou = Math.min(0.6, U.uOptique.value.x * Math.abs(d / U.uOptique.value.y - 1))
        U.uMouv.value[i].set(vit[a] * pose, vit[a + 1] * pose, vit[a + 2] * pose, flou)
      }

      U.uPuissance.value.set(lampe(1), lampe(2), lampe(3))
      U.uFond.value = lampe(4)
      U.uPorte.value = lampe(5)
      U.uCalme.value = lampe(6)
      U.uPoche.value = lampe(7) * (1 + 0.04 * Math.sin(temps * 1.3))
      U.uHaut.value = portrait ? 1 : 0
      U.uTemps.value = temps
      // Le choc fait vibrer l'air : les lampes se balancent un peu plus après l'impact.
      const choc = Math.max(0, (p - 0.13) / 0.2)
      U.uVent.value = 0.35 + (choc > 0 ? 1.3 * Math.exp(-choc * 1.1) * Math.min(1, choc * 8) : 0)
      salle.uCraie.value.w = choc
      U.uOnde.value.z = 26 * (1 - Math.exp(-choc * 1.6))
      U.uOnde.value.w = choc > 0 ? Math.exp(-choc * 2.4) * Math.min(1, choc * 12) : 0
      billes.trier(camera)
      ombres.rendre(gl)
    },
    liberer() {
      vivant = false
      billes.liberer()
      decor.liberer()
      salle.liberer()
      ombres.liberer()
      eclair.dispose()
      grain.dispose()
      U.uChiffres.value?.dispose()
    },
  }
}

type MondeConstruit = ReturnType<typeof creerMonde> extends Generator<unknown, infer M> ? M : never

export default function MondeJball({ progress, pointer, velocity, tier }: WorldProps) {
  const gl = useThree((s) => s.gl)
  const portrait = useThree((s) => s.size.width < s.size.height)
  const [monde, setMonde] = useState<MondeConstruit | null>(null)
  const chantier = useRef<{ avancer: (camera: THREE.Camera) => void } | null>(null)

  useEffect(() => {
    const etapes = creerMonde(gl, tier === "high", portrait)
    let actif = true
    let construit: MondeConstruit | null = null
    chantier.current = {
      avancer(camera) {
        if (construit) return
        const etape = etapes.next()
        if (!etape.done) return
        construit = etape.value
        void construit.preparer(camera).then(() => actif && setMonde(construit))
      },
    }
    return () => {
      actif = false
      chantier.current = null
      setMonde(null)
      // Chantier abandonné en route : on le termine pour pouvoir tout libérer.
      while (!construit) {
        const etape = etapes.next()
        if (etape.done) construit = etape.value
      }
      construit?.liberer()
    }
  }, [gl, tier, portrait])

  useFrame(({ camera, clock, size, viewport }) => {
    if (!monde) return chantier.current?.avancer(camera)
    monde.maj(
      camera as THREE.PerspectiveCamera,
      progress.current,
      clock.elapsedTime,
      pointer.current,
      velocity.current,
      size.height * viewport.dpr,
      size.width / size.height,
    )
  })

  return monde && <primitive object={monde.racine} dispose={null} />
}
