import { useEffect, useMemo } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import * as THREE from "three"
import type { WorldProps } from "../types"
import { cadrer, versPlan } from "./cadrage"
import { creerCommuns } from "./commun"
import { creerDuvet, creerFuseau } from "./duvet"
import { creerEtoffe } from "./etoffe"
import { creerFils, creerFranges } from "./fils"
import { creerFond } from "./fond"
import { PREMIERE } from "./langues"
import { borner, etape, lineaire, melange } from "./mesures"
import { creerMetier, creerPeluches } from "./metier"
import { creerNoms, type Vie } from "./noms"

/** Position du métier selon p : il entre par la gauche et laisse l'étoffe derrière lui. */
const marche: [number, number][] = [
  [0.19, -14],
  [0.25, -7.4],
  [0.33, -3.6],
  [0.44, -1.5],
  [0.53, 5],
  [0.58, 16],
]
function front(p: number) {
  if (p <= marche[0][0]) return -20
  for (let i = 1; i < marche.length; i++) {
    if (p < marche[i][0]) return melange(marche[i - 1][1], marche[i][1], lineaire(marche[i - 1][0], marche[i][0], p))
  }
  return 20
}

function creerMonde(tier: "high" | "low") {
  const communs = creerCommuns()
  const vie: Vie = { active: true }
  const fond = creerFond(communs)
  const fils = creerFils(communs, tier)
  const noms = creerNoms(communs, tier, vie)
  const metier = creerMetier(communs, tier)
  const etoffe = creerEtoffe(communs, tier, vie)
  const franges = creerFranges(communs, tier)
  const peluches = creerPeluches(communs, tier)
  const duvet = creerDuvet(communs, tier)
  const fuseau = creerFuseau(communs)
  const groupe = new THREE.Group()
  const pieces = [fond, fuseau, fils, duvet, noms, metier, etoffe, franges, peluches]
  for (const { objet } of pieces) groupe.add(objet)
  const liberer = () => {
    noms.liberer()
    for (const { objet, materiau } of pieces) {
      objet.geometry.dispose()
      materiau.dispose()
    }
    etoffe.liberer()
    communs.tVoix.value.dispose()
    communs.tPli.value.dispose()
  }
  return { communs, fond, fils, noms, metier, etoffe, franges, duvet, fuseau, groupe, vie, liberer }
}

const coin = new THREE.Vector3()

/** NkapLingua : douze voix, une seule étoffe. */
export default function MondeNkaplingua({ progress, pointer, velocity, tier }: WorldProps) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const gl = useThree((s) => s.gl)
  const monde = useMemo(() => creerMonde(tier), [tier])
  useEffect(() => {
    monde.vie.active = true
    return () => {
      monde.vie.active = false
      monde.liberer()
    }
  }, [monde])

  // Tous les nuanceurs sont préparés au montage, objets masqués compris. La cible factice compte :
  // un programme destiné à une texture n'est pas le même que celui destiné à l'écran.
  useEffect(() => {
    const cible = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })
    const avant = gl.getRenderTarget()
    gl.setRenderTarget(cible)
    gl.compile(monde.groupe, camera)
    gl.setRenderTarget(avant)
    cible.dispose()
  }, [gl, camera, monde])

  useEffect(() => {
    camera.fov = 35
    camera.near = 0.08
    camera.far = 80
  }, [camera])

  useFrame((etat, delta) => {
    const p = progress.current
    const { size, viewport, clock } = etat
    const temps = clock.elapsedTime
    const portrait = size.width < size.height
    const aspect = size.width / size.height
    const { communs: u, fils, etoffe, franges, metier, noms, fond, duvet, fuseau } = monde

    camera.aspect = aspect
    cadrer(camera, p, portrait, pointer.current, temps)
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()

    u.uTemps.value = temps
    u.uVitesse.value = THREE.MathUtils.clamp(velocity.current, -1, 1)
    u.uPixel.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / (size.height * viewport.dpr)
    u.uPince.value = 1 - etape(-0.05, 0.05, p)
    u.uVoix.value = etape(-0.05, 0.07, p) * (1 + 0.7 * Math.abs(u.uVitesse.value))
    const entree = u.uEntree.value
    for (let c = 0; c < 12; c++) {
      const loin = Math.abs(c - PREMIERE - 0.25)
      const debut = 0.004 + loin * 0.021
      entree[c] = c === PREMIERE ? 1 : lineaire(debut, debut + 0.075, p)
    }
    u.uEcart.value = 0.9 * (1 - etape(0.14, 0.3, p))
    u.uFront.value = front(p)
    u.uMetier.value = etape(0.19, 0.25, p) * (1 - etape(0.5, 0.57, p))
    u.uGonfle.value = 1.5 * etape(0.4, 0.58, p) * (1 - etape(0.57, 0.64, p))
    u.uRideau.value = etape(0.625, 0.83, p)
    u.uMot.value = lineaire(0.565, 0.622, p)
    u.uPorte.value = etape(0.6, 0.72, p) * melange(1, 1.35, lineaire(0.72, 1, p))
    u.uCle.value = 1 - 0.5 * etape(0.62, 0.78, p)
    u.uAmbiance.value = 1 - 0.45 * etape(0.62, 0.78, p)
    u.uVoile.value.set(etape(-0.05, 0.05, p) * (1 - etape(0.585, 0.635, p)), portrait ? 1 : 0)

    // le pointeur, posé sur le plan des fils
    versPlan(camera, pointer.current.x, pointer.current.y, coin)
    const present = Math.min(1, pointer.current.length() * 8)
    u.uMain.value.set(coin.x, coin.y, THREE.MathUtils.damp(u.uMain.value.z, present, 3, Math.min(delta, 0.05)))

    // portion de fils visible : on y concentre les sommets
    let gauche = Infinity
    let droite = -Infinity
    for (let i = 0; i < 4; i++) {
      versPlan(camera, i < 2 ? -1 : 1, i % 2 ? 1 : -1, coin)
      gauche = Math.min(gauche, coin.x)
      droite = Math.max(droite, coin.x)
    }
    const plage = fils.materiau.uniforms.uPlage.value as THREE.Vector2
    plage.set(Math.max(-14, gauche - 0.6), Math.min(17, droite + 1))
    fils.materiau.uniforms.uDensite.value = 1.25
    fils.objet.visible = u.uFront.value < plage.y

    const demiLargeur = Math.tan((camera.fov * Math.PI) / 360) * 15.6 * aspect
    u.uAncre.value = Math.max(2.5, demiLargeur * 1.07)
    etoffe.objet.visible = u.uFront.value > plage.x
    metier.objet.visible = u.uMetier.value > 0.001
    noms.objet.visible = noms.materiau.uniforms.tNoms.value !== null && u.uFront.value < 0
    noms.materiau.uniforms.uDepart.value = -6.05
    noms.materiau.uniforms.uBroderie.value = melange(-6.4, -2.4, lineaire(-0.05, 0.04, p))
    duvet.objet.visible = u.uFront.value < 0 && p < 0.3
    fuseau.objet.visible = u.uPince.value > 0.001
    noms.materiau.uniforms.uCorps.value = portrait ? 0.54 : 0.47

    // le mot remplit la largeur visible, l'espace entre k et a posé sur la fente
    const { rapport, milieu } = etoffe.forme
    const largeMot = Math.min(demiLargeur * 1.84, 7.9 * rapport)
    const cadreMot = etoffe.materiau.uniforms.uMotCadre.value as THREE.Vector4
    const hautMot = (largeMot / rapport) * (portrait ? 1.35 : 1)
    cadreMot.set(-largeMot * milieu, hautMot / 2, largeMot, hautMot)

    const ouvert = borner((u.uRideau.value - 0.03) * 6)
    franges.materiau.uniforms.uFranges.value = ouvert
    franges.objet.visible = ouvert > 0.001

    const halo = fond.materiau.uniforms.uHalo.value as THREE.Vector4
    const centre = etape(-0.1, 0.06, p) * (1 - etape(0.58, 0.68, p))
    halo.set(portrait ? 0 : -0.45 * centre, portrait ? 0.42 * centre : 0.05, portrait ? 0.9 : 1.15, 1)
    fond.materiau.uniforms.uAspect.value = aspect
  })

  return <primitive object={monde.groupe} />
}
