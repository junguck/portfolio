import { Suspense, useMemo, useRef } from "react"
import { Canvas, createPortal, useFrame, useThree } from "@react-three/fiber"
import * as THREE from "three"
import type { MondeId } from "../data/projets"
import { Monde } from "./registre"
import { creerCible, creerEcran, DPR, reglerMoteur } from "./rendu"
import type { Ref } from "./types"

type SceneProps = { id: MondeId; cible: Ref<number>; tier: "high" | "low" }

/** Affiche un seul monde, dans les mêmes conditions que le passage complet. Sert aux pages de développement. */
function Scene({ id, cible, tier }: SceneProps) {
  const Contenu = Monde[id]
  const scene = useMemo(() => new THREE.Scene(), [])
  const camera = useMemo(() => {
    const c = new THREE.PerspectiveCamera(35, 1, 0.1, 200)
    c.position.z = 8
    return c
  }, [])
  const tampon = useMemo(() => creerCible(tier), [tier])
  const ecran = useMemo(() => creerEcran(), [])
  const progress = useRef(cible.current)
  const velocity = useRef(0)
  const pointer = useRef(new THREE.Vector2())
  const principale = useThree((s) => s.scene)

  useFrame((etat, delta) => {
    const dt = Math.min(delta, 0.05)
    const avant = progress.current
    progress.current = THREE.MathUtils.damp(progress.current, cible.current, 7, dt)
    velocity.current = THREE.MathUtils.damp(velocity.current, (progress.current - avant) / Math.max(dt, 1e-3), 6, dt)
    pointer.current.lerp(etat.pointer, 1 - Math.exp(-5 * dt))

    const { gl, size, viewport } = etat
    const l = Math.round(size.width * viewport.dpr)
    const h = Math.round(size.height * viewport.dpr)
    if (tampon.width !== l || tampon.height !== h) tampon.setSize(l, h)
    camera.aspect = size.width / size.height
    camera.updateProjectionMatrix()

    gl.setRenderTarget(tampon)
    gl.clear()
    gl.render(scene, camera)
    gl.setRenderTarget(null)
    ;(ecran.material as THREE.ShaderMaterial).uniforms.carte.value = tampon.texture
    gl.render(principale, etat.camera)
  }, 1)

  return (
    <>
      <primitive object={ecran} />
      {createPortal(
        <Suspense fallback={null}>
          <Contenu progress={progress} pointer={pointer} velocity={velocity} tier={tier} />
        </Suspense>,
        scene,
        { camera },
      )}
    </>
  )
}

export default function MondeSeul({ id, cible, tier }: SceneProps) {
  return (
    <Canvas
      flat
      dpr={DPR[tier]}
      gl={{ antialias: false, powerPreference: "high-performance" }}
      onCreated={({ gl }) => reglerMoteur(gl)}
    >
      <Scene id={id} cible={cible} tier={tier} />
    </Canvas>
  )
}
