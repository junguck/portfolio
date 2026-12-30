import { useEffect, useMemo } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import type { PerspectiveCamera } from "three"
import type { WorldProps } from "../types"
import { creerMonde } from "./monde"

/** Libert : une chambre bleue où un livre se fabrique, feuille après feuille, puis s'ouvre comme une porte. */
export default function MondeLibert({ progress, pointer, velocity, tier }: WorldProps) {
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const monde = useMemo(() => creerMonde(tier), [tier])

  useEffect(() => {
    const arreter = monde.preparer(gl)
    return () => {
      arreter()
      monde.liberer()
      camera.clearViewOffset()
    }
  }, [monde, gl, camera])

  useFrame(({ size, clock }, delta) => {
    monde.maj(gl, camera, size.width, size.height, progress.current, pointer.current.x, pointer.current.y, velocity.current, clock.elapsedTime, Math.min(delta, 0.05))
  })

  return <primitive object={monde.racine} />
}
