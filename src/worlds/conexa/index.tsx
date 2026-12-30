import { useEffect, useMemo } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import * as THREE from "three"
import type { WorldProps } from "../types"
import { creerCampus } from "./campus"
import { cadreA, cadrer, creerEtat, etatA, type Cadre } from "./scenario"

/** Conexa : un campus miniature la nuit, qui tient sur l'écran d'un téléphone. */
export default function MondeConexa({ progress, pointer, velocity, tier }: WorldProps) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const campus = useMemo(() => creerCampus(tier), [tier])
  const etat = useMemo(creerEtat, [])
  const cadre = useMemo<Cadre>(() => ({ x: 0, y: 0, z: 0, distance: 1, azimut: 0, elevation: 0, texte: 0, fov: 35 }), [])

  useEffect(() => () => campus.dispose(), [campus])

  useFrame(({ gl, clock, size, viewport }) => {
    const p = progress.current
    const t = clock.elapsedTime
    const { U } = campus
    campus.preparer(gl)
    etatA(p, etat)
    U.uTemps.value = t
    U.uCrepuscule.value = etat.crepuscule
    U.uFenetres.value = etat.fenetres
    U.uBrume.value = etat.brume
    U.uBord.value = etat.bord
    U.uInterface.value = etat.interface
    U.uVoile.value = etat.voile
    U.uForces.value = etat.forces
    U.uMats.value.fromArray(etat.mats)
    U.uCoeur.value.set(etat.coeur, etat.rencontre)
    U.uPassage.value = etat.passage
    U.uForceArcs.value = etat.arcs
    U.uRideau.value = etat.rideau
    U.uStore.value = etat.store
    U.uVol.value = etat.ballon
    U.uRangs.value = etat.rangs
    U.uOuverture.value = etat.ouverture
    U.uLueur.value = etat.lueur
    U.uPas.value = p * 0.12
    U.uBas.value = size.width >= 768 ? 0 : 1
    campus.animer(t, etat.ballon)

    // la caméra respire, suit un peu le pointeur et prend de l'élan avec le défilement
    cadreA(p, cadre)
    const axe = 1 - etat.lueur * 0.75
    const a = cadre.azimut + (pointer.current.x * -0.05 + Math.sin(t * 0.21) * 0.008) * axe
    const e = Math.max(0.02, cadre.elevation + (pointer.current.y * -0.03 + Math.sin(t * 0.17 + 1) * 0.005) * axe)
    const d = cadre.distance
    camera.position.set(cadre.x + d * Math.sin(a) * Math.cos(e), cadre.y + d * Math.sin(e), cadre.z + d * Math.cos(a) * Math.cos(e))
    camera.up.set(0, 1, 0)
    camera.lookAt(cadre.x, cadre.y, cadre.z)
    camera.near = Math.max(0.1, d * 0.03)
    camera.far = 400
    const elan = Math.min(1, Math.abs(velocity.current)) * 2.5
    const tan = cadrer(camera, size.width, size.height, cadre.texte, cadre.fov + elan)
    U.uPixel.value = (2 * tan) / (size.height * viewport.dpr)
  })

  return <primitive object={campus.groupe} />
}
