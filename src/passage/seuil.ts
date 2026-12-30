import * as THREE from "three"
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { blocPorte, formeArche } from "../ui/volumes"
import { creerHalo, creerPortail, creerStudio } from "./partage"

const lisse = THREE.MathUtils.smoothstep
const TAN = Math.tan(THREE.MathUtils.degToRad(17.5))

/** La porte noire qui sépare deux mondes : elle arrive de loin, s'ouvre, puis on la franchit. */
export function creerSeuil(gl: THREE.WebGLRenderer) {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 400)
  const studio = creerStudio(gl)
  scene.environment = studio.texture

  const laque = new THREE.MeshPhysicalMaterial({
    color: "#0a0a0b",
    roughness: 0.4,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 0.7,
  })
  const portail = creerPortail()
  const halo = creerHalo()
  const porte = new THREE.Group()
  scene.add(porte)

  porte.add(new THREE.Mesh(blocPorte(), laque))

  const ouverture = new THREE.ShapeGeometry(formeArche(3.06, 5.23))
  const p = ouverture.attributes.position
  const uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) uv.set([p.getX(i) / 3.06 + 0.5, p.getY(i) / 5.23], i * 2)
  ouverture.setAttribute("uv", new THREE.BufferAttribute(uv, 2))
  const fond = new THREE.Mesh(ouverture, portail)
  fond.position.z = -0.66
  porte.add(fond)

  const gond = new THREE.Group()
  gond.position.set(-1.48, 0, 0.6)
  const feuille = new THREE.ExtrudeGeometry(formeArche(2.95, 5.16), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelOffset: -0.03,
    bevelSegments: 2,
  })
  const battant = new THREE.Mesh(toCreasedNormals(feuille, 0.6), laque)
  feuille.dispose()
  battant.position.set(1.48, 0, -0.1)
  const poignee = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 32, 20),
    new THREE.MeshStandardMaterial({ color: "#ff5114", roughness: 0.25, metalness: 0.2 }),
  )
  poignee.position.set(2.62, 2.3, 0.18)
  gond.add(battant, poignee)
  porte.add(gond)

  const lampe = new THREE.PointLight("#ff5114", 0, 14)
  lampe.position.set(0, 2.6, -0.2)
  porte.add(lampe)
  const cle = new THREE.DirectionalLight("#ffffff", 1.4)
  cle.position.set(-6, 8, 9)
  scene.add(cle)

  const rayonnement = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), halo)
  rayonnement.position.set(0, 3.4, -0.72)
  rayonnement.renderOrder = 5
  porte.add(rayonnement)

  return {
    scene,
    camera,
    /** q : 0 → 1 pendant le départ du monde */
    poser(q: number, aspect: number, pointeur: THREE.Vector2) {
      const pres = 0.85 * Math.min(1.5 / (TAN * aspect), 2 / TAN)
      const milieu = Math.max(13.5, 4.4 / (TAN * aspect))
      const loin = 170
      const a = lisse(q, 0, 0.42)
      const b = lisse(q, 0.42, 1)
      const d = q < 0.42 ? loin * Math.pow(milieu / loin, 1 - Math.pow(1 - a, 1.6)) : milieu * Math.pow(pres / milieu, b)
      const libre = 1 - b
      const y = THREE.MathUtils.lerp(2.05, 3.4, libre)
      camera.aspect = aspect
      camera.position.set(pointeur.x * 0.9 * libre, y + pointeur.y * 0.4 * libre, d - 0.66)
      camera.lookAt(0, y, -0.66)
      camera.updateProjectionMatrix()

      porte.scale.setScalar(Math.max(0.0001, lisse(q, 0, 0.07)))
      const ouvert = lisse(q, 0.26, 0.62)
      gond.rotation.y = -0.05 - ouvert * 2.0
      portail.uniforms.voir.value = lisse(q, 0.36, 0.8)
      halo.uniforms.force.value = (0.35 + ouvert * 0.5) * (1 - lisse(q, 0.55, 0.85))
      lampe.intensity = 4 + ouvert * 14
    },
    liberer() {
      studio.dispose()
      porte.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose()
          ;(o.material as THREE.Material).dispose()
        }
      })
    },
  }
}
