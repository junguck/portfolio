import { useEffect, useMemo, useRef } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import * as THREE from "three"
import { gsap } from "gsap"
import { formeArche, lettre } from "../ui/volumes"
import { creerHalo, creerPortail, creerStudio } from "../passage/partage"
import type { WorldProps } from "../worlds/types"
import { auMomentDouvrir } from "./entree"
import Mot from "./Mot"
import Portrait from "./Portrait"

const TAN = Math.tan(THREE.MathUtils.degToRad(14))
const lisse = THREE.MathUtils.smoothstep

/** Cadrage : sur écran large le nom encadre la porte, sur téléphone il passe devant et dessous. */
function cadrer(aspect: number) {
  if (aspect > 1.1) {
    const h = 5.5
    const s = Math.min(0.235, Math.max(0.09, ((h * aspect) / 2 - 1.42 - 0.62) / 13.58))
    return { large: true, h, y: 2.25, s, z: h / 2 / TAN + 0.55 }
  }
  const l = 3.25
  const h = Math.max(6.2, l / aspect)
  return { large: false, h, y: 4.6 + h * 0.095 - h / 2, s: 0.155, z: h / 2 / TAN + 0.55 }
}

/**
 * L'accueil : sur un mur de studio, le « n » de « bryan » est une porte.
 * Bryan se tient dedans, éclairé par la lumière orange de l'autre côté.
 */
export default function SceneAccueil({ progress, pointer, tier }: WorldProps) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const taille = useThree((s) => s.size)
  const cadre = useMemo(() => cadrer(taille.width / taille.height), [taille.width, taille.height])

  const intro = useRef({ recul: 0, corps: 0, mot: 0 })
  const depart = useRef(0)
  const arrivee = useRef(0)
  const fermeture = useRef(0)
  const devant = useRef<THREE.Group>(null)
  const curseur = useRef(new THREE.Vector3(99, 99, 0))
  const nuit = useRef(document.documentElement.dataset.lumiere === "nuit" ? 1 : 0)
  const rayon = useMemo(() => new THREE.Raycaster(), [])

  const objets = useMemo(() => {
    const laque = new THREE.MeshPhysicalMaterial({
      color: "#0b0b0c",
      roughness: 0.42,
      clearcoat: 1,
      clearcoatRoughness: 0.07,
      envMapIntensity: 0.75,
    })
    const petites = laque.clone()
    const claires = new THREE.MeshPhysicalMaterial({
      color: "#ff5114",
      roughness: 0.35,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 0.55,
    })
    const mur = new THREE.ShaderMaterial({
      uniforms: { nuit: { value: 0 }, lueur: { value: 1 } },
      vertexShader: /* glsl */ `
        varying vec2 p;
        void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform float nuit, lueur; varying vec2 p;
        void main() {
          float g = clamp(0.5 + (p.x * 0.07 - (p.y - 2.2) * 0.1), 0.0, 1.0);
          vec3 c = mix(mix(vec3(0.86), vec3(0.62, 0.61, 0.6), g * g), mix(vec3(0.016), vec3(0.004), g), nuit);
          float d = max(length((p - vec2(0.0, 1.9)) * vec2(1.0, 0.72)) - 1.5, 0.0);
          vec3 l = vec3(1.0, 0.083, 0.007) * lueur;
          c = mix(c, c * vec3(1.0, 0.52, 0.36), exp(-d * 1.7) * 0.3 * lueur * (1.0 - nuit));
          c += l * exp(-d * 1.15) * mix(0.03, 0.2, nuit);
          gl_FragColor = vec4(c, 1.0);
        }
      `,
    })
    return {
      laque,
      petites,
      claires,
      mur,
      ombre: new THREE.ShadowMaterial({ opacity: 0.4 }),
      trou: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.2, 0.02) }),
      portail: creerPortail(),
      halo: creerHalo(),
      n: lettre("n", { profondeur: 1.1, biseau: 0.03, finesse: 40, segments: 4 }),
      arche: (() => {
        const g = new THREE.ShapeGeometry(formeArche(1.72, 4.04))
        const p = g.attributes.position
        const uv = new Float32Array(p.count * 2)
        for (let i = 0; i < p.count; i++) uv.set([p.getX(i) / 1.72 + 0.5, p.getY(i) / 4.04], i * 2)
        g.setAttribute("uv", new THREE.BufferAttribute(uv, 2))
        return g
      })(),
    }
  }, [])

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

  useEffect(
    () =>
      auMomentDouvrir(() => {
        gsap
          .timeline()
          .to(intro.current, { recul: 1, duration: 2.1, ease: "expo.out" }, 0)
          .to(intro.current, { corps: 1, duration: 1.7, ease: "power1.inOut" }, 0.25)
          .to(intro.current, { mot: 1, duration: 1.5, ease: "none" }, 0.7)
      }),
    [],
  )

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const f = progress.current
    const i = intro.current
    nuit.current = THREE.MathUtils.damp(nuit.current, document.documentElement.dataset.lumiere === "nuit" ? 1 : 0, 4, dt)
    const n = nuit.current
    objets.mur.uniforms.nuit.value = n
    objets.petites.color.setRGB(0.0035 + n * 0.8, 0.0035 + n * 0.78, 0.004 + n * 0.74)
    objets.ombre.opacity = 0.4 * (1 - n * 0.5)
    objets.halo.uniforms.force.value = 0.025 + n * 0.05
    objets.portail.uniforms.voir.value = lisse(f, 0.36, 0.74)

    depart.current = lisse(f, 0.05, 0.42)
    arrivee.current = i.corps
    fermeture.current = i.mot * (1 - lisse(f, 0.04, 0.5))

    // Au téléphone, le nom est devant la porte : il s'efface vers le bas avant la traversée
    if (devant.current) devant.current.position.y = -lisse(f, 0.18, 0.62) * 3.4

    // Caméra : recul à l'entrée, puis traversée de l'arche à vitesse apparente constante
    const aspect = camera.aspect
    const pres = 0.86 * Math.min(0.84 / (TAN * aspect), 1.55 / TAN)
    const loin = cadre.z + 0.5
    const avance = Math.pow(lisse(f, 0.06, 1.0), 1.15)
    const depuis = pres * Math.pow(loin / pres, i.recul)
    const d = depuis * Math.pow(pres / depuis, avance)
    const libre = (1 - avance) * i.recul
    camera.fov = 28
    camera.position.set(pointer.current.x * 0.42 * libre, THREE.MathUtils.lerp(1.65, cadre.y, libre) + pointer.current.y * 0.2 * libre, d - 0.5)
    camera.lookAt(0, THREE.MathUtils.lerp(1.65, cadre.y, libre), -0.5)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()

    // Le pointeur projeté sur le mur ouvre les lettres qu'il frôle
    if (pointer.current.x !== 0 || pointer.current.y !== 0) {
      rayon.setFromCamera(pointer.current, camera)
      const { origin, direction } = rayon.ray
      const t = (0.1 - origin.z) / direction.z
      curseur.current.set(origin.x + direction.x * t, origin.y + direction.y * t, 0)
    }
  })

  const s = cadre.s
  const ombres = tier === "high" ? 2048 : 1024
  return (
    <>
      <directionalLight
        position={[-5, 8.5, 9]}
        intensity={2.1}
        castShadow
        shadow-mapSize={[ombres, ombres]}
        shadow-radius={5}
        shadow-bias={-0.0006}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-far={30}
      />
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 1.9, 0.15]} color="#ff5114" intensity={9} distance={4} />

      <mesh position={[0, 2.2, -0.56]} material={objets.mur}>
        <planeGeometry args={[60, 40]} />
      </mesh>
      <mesh position={[0, 2.2, -0.555]} material={objets.ombre} receiveShadow>
        <planeGeometry args={[30, 20]} />
      </mesh>

      <mesh geometry={objets.arche} material={objets.portail} position={[0, 0, -0.5]} />
      <mesh geometry={objets.n} material={objets.laque} position={[-1.42, 0, 0]} castShadow receiveShadow />
      <mesh position={[0, -0.05, 0.1]} material={objets.laque} castShadow>
        <boxGeometry args={[3.2, 0.1, 1.3]} />
      </mesh>
      <mesh position={[0, 2.3, 0.62]} material={objets.halo} renderOrder={8}>
        <planeGeometry args={[7.5, 9]} />
      </mesh>

      <group position={[-0.12, 1.74, -0.12]}>
        <Portrait hauteur={3.9} depart={depart} arrivee={arrivee} pointer={pointer} tier={tier} />
      </group>

      {cadre.large ? (
        <>
          <Mot texte="brya" echelle={s} position={[-1.66 - 13.58 * s, 0, -0.55]} fermeture={fermeture} curseur={curseur} materiau={objets.petites} lumiere={objets.trou} />
          <Mot texte="jun" echelle={s} position={[1.66, 7.34 * s, -0.55]} fermeture={fermeture} curseur={curseur} materiau={objets.petites} lumiere={objets.trou} rang={4} />
          <Mot texte="guck" echelle={s} position={[1.66, 0, -0.55]} fermeture={fermeture} curseur={curseur} materiau={objets.petites} lumiere={objets.trou} rang={6} />
        </>
      ) : (
        <group ref={devant}>
          <Mot texte="bryan" echelle={s} position={[-8.58 * s, 0.36, 0.62]} fermeture={fermeture} curseur={curseur} materiau={objets.claires} lumiere={objets.trou} halo={0.4} />
          <Mot texte="jun guck" echelle={0.112} position={[-1.402, -0.96, -0.55]} fermeture={fermeture} curseur={curseur} materiau={objets.petites} lumiere={objets.trou} rang={3} />
        </group>
      )}
    </>
  )
}
