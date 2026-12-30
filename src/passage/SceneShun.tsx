import { useEffect, useMemo, useRef } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import * as THREE from "three"
import Mot from "../accueil/Mot"
import type { WorldProps } from "../worlds/types"
import { creerStudio } from "./partage"

const TAN = Math.tan(THREE.MathUtils.degToRad(15))
const LARGEUR = 13.58

/** Fin du passage : la lumière orange elle-même. Le mot « shun » s'y referme, lettre par lettre. */
export default function SceneShun({ progress, pointer, tier }: WorldProps) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const fermeture = useRef(0)
  const curseur = useRef(new THREE.Vector3(99, 99, 0))
  const rayon = useMemo(() => new THREE.Raycaster(), [])
  const objets = useMemo(
    () => ({
      laque: new THREE.MeshPhysicalMaterial({ color: "#0b0b0c", roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 0.8 }),
      trou: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.15, 0.7) }),
      ombre: new THREE.ShadowMaterial({ opacity: 0.38, color: "#3a0b00" }),
      mur: new THREE.ShaderMaterial({
        vertexShader: `varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `varying vec2 p; void main() {
          float d = length(p * vec2(0.075, 0.1));
          gl_FragColor = vec4(mix(vec3(1.0, 0.115, 0.014), vec3(0.8, 0.045, 0.003), smoothstep(0.1, 1.1, d)), 1.0);
        }`,
      }),
    }),
    [],
  )

  useEffect(() => {
    const studio = creerStudio(gl)
    scene.environment = studio.texture
    gl.shadowMap.enabled = true
    return () => {
      scene.environment = null
      studio.dispose()
      Object.values(objets).forEach((o) => o.dispose())
    }
  }, [gl, scene, objets])

  useFrame(() => {
    const f = progress.current
    fermeture.current = THREE.MathUtils.smoothstep(f, -0.22, 0.24)
    const largeurVue = LARGEUR / (camera.aspect > 1.1 ? 0.8 : 0.86)
    const z = largeurVue / (2 * TAN * camera.aspect)
    // Le mot reste dans la moitié haute : le texte vient dessous
    const y = camera.aspect > 1.1 ? 2.3 - z * TAN * 0.26 : 2.3 - z * TAN * 0.3
    camera.fov = 30
    const recul = 1 - THREE.MathUtils.smoothstep(f, -0.34, 0.3) * 0.12
    camera.position.set(pointer.current.x * 1.4, y + pointer.current.y * 0.7, z * recul * 1.12 + 1)
    camera.lookAt(0, y, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if (pointer.current.x !== 0 || pointer.current.y !== 0) {
      rayon.setFromCamera(pointer.current, camera)
      const { origin, direction } = rayon.ray
      const t = (0.5 - origin.z) / direction.z
      curseur.current.set(origin.x + direction.x * t, origin.y + direction.y * t, 0)
    }
  })

  const ombres = tier === "high" ? 2048 : 1024
  return (
    <>
      <directionalLight
        position={[-9, 14, 16]}
        intensity={2.4}
        castShadow
        shadow-mapSize={[ombres, ombres]}
        shadow-radius={8}
        shadow-bias={-0.0008}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-far={50}
      />
      <ambientLight intensity={0.4} />
      <mesh material={objets.mur} position-z={-0.02}>
        <planeGeometry args={[160, 120]} />
      </mesh>
      <mesh material={objets.ombre} position-z={-0.01} receiveShadow>
        <planeGeometry args={[60, 40]} />
      </mesh>
      <Mot texte="shun" echelle={1} position={[-LARGEUR / 2, 0, 0]} fermeture={fermeture} curseur={curseur} materiau={objets.laque} lumiere={objets.trou} halo={0.25} />
    </>
  )
}
