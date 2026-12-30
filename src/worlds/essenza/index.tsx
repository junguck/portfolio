import { useEffect, useMemo } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import type { PerspectiveCamera } from "three"
import type { WorldProps } from "../types"
import { creerScene } from "./scene"

/** Essenza : un flacon qui donne l'heure. Chaque heure est un parfum, et l'aiguille repeint l'espace. */
export default function MondeEssenza({ progress, pointer, velocity, tier }: WorldProps) {
  const monde = useMemo(() => creerScene(tier), [tier])
  const camera = useThree((s) => s.camera) as PerspectiveCamera

  useEffect(() => () => monde.liberer(), [monde])

  useFrame((etat, delta) => {
    monde.maj({
      gl: etat.gl,
      camera,
      largeur: etat.size.width,
      hauteur: etat.size.height,
      dpr: etat.viewport.dpr,
      temps: etat.clock.elapsedTime,
      delta,
      progress: progress.current,
      pointeur: pointer.current,
      vitesse: velocity.current,
    })
  })

  return <primitive object={monde.racine} />
}
