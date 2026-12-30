import * as THREE from "three"
import { creerTrajet, lisser, melanger, tendre, type Plan, type Ressort } from "../moteur/outils"
import { creerPorte } from "../moteur/porte"
import { poserCamera } from "../moteur/camera"
import type { Palier, Tableau } from "../moteur/types"

/** Affiche 1 : « 2027. C'est ouvert. » Une salle noire, le bloc, la porte entrouverte. */
export function creerOuvert(palier: Palier): Tableau {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0, 0, 0)
  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 120)

  const porte = creerPorte({
    palier,
    boites: [
      // Grande source froide, derrière le spectateur, en haut à gauche : le satin de la façade
      { c: [-3.6, 6.4, 9], u: [2.6, 0, 0.8], v: [0, 1.5, -1.2], couleur: "#cdd6ff", force: 1.5, flou: 2 },
      // Rampe au-dessus du bloc : l'arête supérieure et le bord du battant
      { c: [0, 6.6, 1.2], u: [3.4, 0, 0], v: [0, 0, -2], couleur: "#ffffff", force: 9, flou: 0.8 },
      // Lame verticale à gauche : liseré sur les arêtes
      { c: [-6, 2.4, 2], u: [0, 0, 2.6], v: [0, 3, 0], couleur: "#e4e9ff", force: 4.4, flou: 0.8 },
      // Retour chaud, très faible, à droite
      { c: [6, 2, 2], u: [0, 0, -1.8], v: [0, 2.2, 0], couleur: "#ffc9a8", force: 1.5, flou: 0.8 },
    ],
  })
  scene.add(porte.groupe)

  // Écran large : la porte à droite, le titre à gauche. Téléphone : la composition de l'affiche.
  const large: Plan[] = [
    { p: 0, pos: [0, 1.35, 9.6], vers: [0, 1.5, 0], fov: 28, dx: 0.46, dy: 0.02 },
    { p: 0.35, pos: [0.1, 1.35, 7.4], vers: [0, 1.5, 0], fov: 28, dx: 0.3, dy: 0.02 },
    { p: 0.72, pos: [0.06, 1.3, 2.6], vers: [0, 1.36, -1], fov: 32, dx: 0, dy: 0 },
    { p: 1, pos: [0, 1.25, -0.32], vers: [0, 1.3, -4], fov: 40, dx: 0, dy: 0 },
  ]
  const haut: Plan[] = [
    { p: 0, pos: [0, 1.35, 13.4], vers: [0, 1.5, 0], fov: 34, dx: 0, dy: -0.18 },
    { p: 0.35, pos: [0.05, 1.35, 9.5], vers: [0, 1.5, 0], fov: 34, dx: 0, dy: -0.1 },
    { p: 0.72, pos: [0.03, 1.35, 2.8], vers: [0, 1.4, -1], fov: 40, dx: 0, dy: 0 },
    { p: 1, pos: [0, 1.25, -0.32], vers: [0, 1.3, -4], fov: 48, dx: 0, dy: 0 },
  ]
  const trajets = { large: creerTrajet(large), haut: creerTrajet(haut) }

  const angle: Ressort = { x: 0.02, v: 0 }
  const force: Ressort = { x: 0, v: 0 }
  let naissance = -1
  const v = new THREE.Vector3()

  const tableau: Tableau = {
    scene,
    camera,
    halo: 1,
    portail: { texture: null, melange: 0 },
    maj(p, { temps, dt, cadre, souris }) {
      if (naissance < 0) naissance = temps
      const age = temps - naissance

      const sortie = (cadre.portrait ? trajets.haut : trajets.large)(p)
      poserCamera(camera, sortie, cadre)
      const amplitude = 1 - lisser(0.3, 0.7, p)
      camera.position.x += souris.x * 0.35 * amplitude
      camera.position.y += souris.y * 0.12 * amplitude
      v.set(sortie[3], sortie[4], sortie[5])
      camera.lookAt(v)
      camera.updateMatrixWorld()

      // Le pointeur tient le bord libre du battant : on retrouve l'angle qui amène ce bord sous lui.
      const { rayon } = porte.dimensions
      const charniere = v.set(-rayon, 1.3, 0).project(camera).x
      const bord = v.set(rayon, 1.3, 0).project(camera).x
      const u = (souris.x - charniere) / (bord - charniere)
      const suivi = Math.acos(Math.min(0.985, Math.max(-0.42, u)))
      const souffle = Math.sin(temps * 0.55) * 0.05 + Math.sin(temps * 0.23 + 1) * 0.04
      let voulu = melanger(1.2 + souffle, suivi, souris.vif)
      voulu = melanger(voulu, 2.05, lisser(0.02, 0.5, p))
      if (age < 0.5) voulu = 0.02
      tendre(angle, voulu, age < 2.6 ? 9 : 26, age < 2.6 ? 5.2 : 7.6, dt)
      angle.x = Math.min(2.2, Math.max(0.012, angle.x))
      tendre(force, 1, 14, 7, dt)

      porte.communs.uForce.value = force.x
      ;(porte.matTapis.uniforms.uNappe.value as THREE.Vector4).x = 0.052 * lisser(0, 1.6, age)
      const portail = tableau.portail!
      portail.melange = lisser(0.72, 0.9, p)
      porte.matFond.uniforms.uPortail.value = portail.texture
      porte.matFond.uniforms.uMelange.value = portail.texture ? portail.melange : 0
      ;(porte.matFond.uniforms.uTaille.value as THREE.Vector2).set(cadre.pl, cadre.ph)
      tableau.halo = 1 + 1.6 * lisser(0.35, 0.75, p)
      porte.maj(angle.x, camera)
    },
    liberer() {
      porte.liberer()
    },
  }
  return tableau
}
