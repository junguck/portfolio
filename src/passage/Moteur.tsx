import { Suspense, useEffect, useMemo, useRef, type ReactNode } from "react"
import { createPortal, useFrame, useThree } from "@react-three/fiber"
import * as THREE from "three"
import SceneAccueil from "../accueil/Scene"
import { signalerScene } from "../accueil/entree"
import { mondes, projet, type MondeId } from "../data/projets"
import { arrivee } from "../lib/traversee"
import { Monde } from "../worlds/registre"
import { compilation, compiler, creerCible, creerEcran } from "../worlds/rendu"
import { ARRIVEE, DEPART, type Ref } from "../worlds/types"
import { etapes, type EtapeId } from "./etapes"
import { partage } from "./partage"
import SceneShun from "./SceneShun"
import { creerSeuil } from "./seuil"

type Piece = {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  progress: Ref<number>
  pret: boolean
  voile: number
}

type Props = {
  /** Étape + avancée, lue dans le défilement */
  position: Ref<number>
  /** Étapes montées en mémoire */
  montees: number[]
  tier: "high" | "low"
  onEtat: (index: number, avancee: number) => void
}

function remplie(scene: THREE.Scene) {
  let oui = false
  scene.traverseVisible((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points) oui = true
  })
  return oui
}

/** Prépare un monde (compilation des nuanceurs) avant de le déclarer visible. */
function Pret({ piece, cible, children }: { piece: Piece; cible: THREE.WebGLRenderTarget; children: ReactNode }) {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    let vivant = true
    let id = 0
    // Les petites textures d'un monde (ombres, reflets) se préparent aussi : on attend tout le monde.
    const finir = () => {
      if (!vivant) return
      if (compilation()) id = window.setTimeout(finir, 30)
      else piece.pret = true
    }
    const verifier = () => {
      // Certains mondes se construisent en plusieurs images : tant que la scène est vide, on attend.
      if (!remplie(piece.scene)) {
        id = window.setTimeout(verifier, 60)
        return
      }
      void compiler(gl, piece.scene, piece.camera, cible).then(finir)
    }
    id = window.setTimeout(verifier, 30)
    return () => {
      vivant = false
      clearTimeout(id)
      piece.pret = false
      piece.voile = 0
    }
  }, [gl, piece, cible])
  return children
}

/**
 * Le moteur du passage. À chaque image : le monde suivant est rendu dans une texture,
 * puis le monde courant, puis la porte qui montre le suivant ; enfin le tout va à l'écran.
 */
export default function Moteur({ position, montees, tier, onEtat }: Props) {
  const gl = useThree((s) => s.gl)
  const principale = useThree((s) => s.scene)
  const pieces = useMemo(
    () =>
      Object.fromEntries(
        etapes.map((e) => {
          const scene = new THREE.Scene()
          const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200)
          camera.position.z = 8
          const fiche = (mondes as readonly string[]).includes(e.id) ? projet(e.id) : null
          scene.background = new THREE.Color(fiche ? fiche.porte.fond : e.id === "shun" ? "#ff5114" : "#ecebe9")
          return [e.id, { scene, camera, progress: { current: ARRIVEE }, pret: false, voile: 0 }]
        }),
      ) as unknown as Record<EtapeId, Piece>,
    [],
  )
  const cibles = useMemo(() => [creerCible(tier), creerCible(tier)], [tier])
  const ecran = useMemo(() => creerEcran(), [])
  const vide = useMemo(() => new THREE.Scene(), [])
  const seuil = useMemo(() => creerSeuil(gl), [gl])
  const lissee = useRef(position.current)
  const pointer = useRef(new THREE.Vector2())
  const velocity = useRef(0)
  const annonce = useRef(false)
  const seuilPret = useRef(false)

  useEffect(
    () => () => {
      cibles.forEach((c) => c.dispose())
      seuil.liberer()
    },
    [cibles, seuil],
  )

  // Avant les mondes : tout le monde lit la même position.
  useFrame((etat, delta) => {
    const dt = Math.min(delta, 0.05)
    const avant = lissee.current
    const ecart = position.current - avant
    lissee.current = Math.abs(ecart) > 0.6 ? position.current : THREE.MathUtils.damp(avant, position.current, 9, dt)
    const v = THREE.MathUtils.clamp(((lissee.current - avant) / Math.max(dt, 1e-3)) * 1.6, -1.5, 1.5)
    velocity.current = THREE.MathUtils.damp(velocity.current, v, 6, dt)
    pointer.current.lerp(etat.pointer, 1 - Math.exp(-5 * dt))
    partage.temps.value = etat.clock.elapsedTime
    for (let k = 0; k < etapes.length; k++)
      pieces[etapes[k].id].progress.current = THREE.MathUtils.clamp(lissee.current - k, ARRIVEE, 1)
  }, -1)

  useFrame((etat, delta) => {
    const { size, viewport } = etat
    const l = Math.max(1, Math.round(size.width * viewport.dpr))
    const h = Math.max(1, Math.round(size.height * viewport.dpr))
    const aspect = size.width / Math.max(1, size.height)
    for (const c of cibles) if (c.width !== l || c.height !== h) c.setSize(l, h)
    partage.resolution.value.set(l, h)

    const i = Math.min(etapes.length - 1, Math.floor(lissee.current))
    const f = lissee.current - i
    const courante = pieces[etapes[i].id]
    const suivante = i + 1 < etapes.length ? pieces[etapes[i + 1].id] : null
    const accueil = i === 0
    arrivee.prete = courante.pret
    const debut = accueil ? 0.34 : DEPART

    const rendre = (piece: Piece, cible: THREE.WebGLRenderTarget) => {
      piece.camera.aspect = aspect
      piece.camera.updateProjectionMatrix()
      gl.setRenderTarget(cible)
      // Dessiner un monde inachevé forcerait le navigateur à finir ses nuanceurs d'un coup : la page se figerait.
      if (piece.pret) gl.render(piece.scene, piece.camera)
      else {
        vide.background = piece.scene.background
        gl.render(vide, piece.camera)
      }
    }

    if (suivante && f > debut) {
      suivante.voile = suivante.pret ? Math.min(1, suivante.voile + delta * 2.5) : 0
      partage.pret.value = suivante.voile
      rendre(suivante, cibles[1])
      partage.suivante.value = cibles[1].texture
    }
    courante.voile = courante.pret ? Math.min(1, courante.voile + delta * 2.5) : 0
    rendre(courante, cibles[0])

    if (!accueil && suivante && f > DEPART && seuilPret.current) {
      seuil.poser((f - DEPART) / (1 - DEPART), aspect, pointer.current)
      const auto = gl.autoClear
      gl.autoClear = false
      gl.clearDepth()
      gl.render(seuil.scene, seuil.camera)
      gl.autoClear = auto
    }

    gl.setRenderTarget(null)
    ;(ecran.material as THREE.ShaderMaterial).uniforms.carte.value = cibles[0].texture
    ;(ecran.material as THREE.ShaderMaterial).uniforms.voile.value = accueil ? 1 : courante.voile
    ;((ecran.material as THREE.ShaderMaterial).uniforms.fond.value as THREE.Color).copy(courante.scene.background as THREE.Color)
    gl.render(principale, etat.camera)

    if (!annonce.current && pieces.accueil.pret) {
      annonce.current = true
      signalerScene()
      // La porte entre les mondes se prépare pendant qu'on regarde l'accueil.
      void compiler(gl, seuil.scene, seuil.camera, cibles[0]).then(() => void (seuilPret.current = true))
    }
    onEtat(i, f)
  }, 1)

  return (
    <>
      <primitive object={ecran} />
      {montees.map((k) => {
        const id = etapes[k].id
        const piece = pieces[id]
        const props = { progress: piece.progress, pointer, velocity, tier }
        const Contenu = id === "accueil" ? SceneAccueil : id === "shun" ? SceneShun : Monde[id as MondeId]
        return (
          <group key={id}>
            {createPortal(
              <Suspense fallback={null}>
                <Pret piece={piece} cible={cibles[0]}>
                  <Contenu {...props} />
                </Pret>
              </Suspense>,
              piece.scene,
              { camera: piece.camera },
            )}
          </group>
        )
      })}
    </>
  )
}
