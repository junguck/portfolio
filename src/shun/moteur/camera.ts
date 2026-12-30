import * as THREE from "three"
import type { Cadre } from "./types"

const cible = new THREE.Vector3()

/** Applique une prise de vue (voir Plan) à la caméra, décentrement compris. */
export function poserCamera(camera: THREE.PerspectiveCamera, s: Float64Array, cadre: Cadre) {
  camera.position.set(s[0], s[1], s[2])
  camera.up.set(Math.sin(s[9]), Math.cos(s[9]), 0)
  camera.lookAt(cible.set(s[3], s[4], s[5]))
  camera.fov = s[6]
  camera.aspect = cadre.ratio
  camera.updateProjectionMatrix()
  camera.projectionMatrix.elements[8] = -s[7]
  camera.projectionMatrix.elements[9] = -s[8]
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
}
