import * as THREE from "three"
import { rendreDansTexture } from "../rendu"
import { cuisson as nuanceur, TAILLE } from "./nuanceurs"
import type { Chantier } from "./plan"

/** Carte de relief vue du dessus : hauteur des bâtiments et des arbres, et lumière qui sort des façades. */
function relief(c: Chantier) {
  const pas = 14
  const [L, P] = TAILLE
  const l = L * pas
  const p = P * pas
  const d = new Float32Array(l * p * 2)
  for (const e of c.emprises) {
    const cs = Math.cos(e.angle)
    const sn = Math.sin(e.angle)
    const ex = Math.abs(cs) * e.hx + Math.abs(sn) * e.hz
    const ez = Math.abs(sn) * e.hx + Math.abs(cs) * e.hz
    const i0 = Math.max(0, Math.floor((e.x - ex + L / 2) * pas))
    const i1 = Math.min(l - 1, Math.ceil((e.x + ex + L / 2) * pas))
    const j0 = Math.max(0, Math.floor((e.z - ez + P / 2) * pas))
    const j1 = Math.min(p - 1, Math.ceil((e.z + ez + P / 2) * pas))
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const x = (i + 0.5) / pas - L / 2 - e.x
        const z = (j + 0.5) / pas - P / 2 - e.z
        if (Math.abs(cs * x - sn * z) > e.hx || Math.abs(sn * x + cs * z) > e.hz) continue
        const k = (j * l + i) * 2
        if (e.h > d[k]) {
          d[k] = e.h
          d[k + 1] = e.lumiere
        }
      }
  }
  for (let a = 0; a < c.arbres.length; a += 4) {
    const [ax, az, t] = [c.arbres[a], c.arbres[a + 1], c.arbres[a + 2]]
    const r = t * 0.34
    const i0 = Math.max(0, Math.floor((ax - r + L / 2) * pas))
    const i1 = Math.min(l - 1, Math.ceil((ax + r + L / 2) * pas))
    const j0 = Math.max(0, Math.floor((az - r + P / 2) * pas))
    const j1 = Math.min(p - 1, Math.ceil((az + r + P / 2) * pas))
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const x = (i + 0.5) / pas - L / 2 - ax
        const z = (j + 0.5) / pas - P / 2 - az
        if (x * x + z * z > r * r) continue
        const k = (j * l + i) * 2
        d[k] = Math.max(d[k], t * 0.75)
      }
  }
  const t = new THREE.DataTexture(d, l, p, THREE.RGFormat, THREE.FloatType)
  t.needsUpdate = true
  return t
}

/** Texture d'éclairage du sol, calculée une seule fois par la carte graphique. */
export function creerCuisson(c: Chantier, tier: "high" | "low") {
  const fin = tier === "high"
  const pas = fin ? 26 : 16
  const cible = new THREE.WebGLRenderTarget(TAILLE[0] * pas, TAILLE[1] * pas, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
    generateMipmaps: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  })
  const lampes = Array.from({ length: 80 }, (_, i) =>
    i * 3 < c.lampes.length ? new THREE.Vector3(c.lampes[i * 3], c.lampes[i * 3 + 1], c.lampes[i * 3 + 2]) : new THREE.Vector3(),
  )

  let four: { scene: THREE.Scene; vider: () => void } | null = null
  const allumer = () => {
    const carte = relief(c)
    const materiau = new THREE.ShaderMaterial({
      defines: { DIRECTIONS: fin ? 24 : 14, PAS: fin ? 12 : 9 },
      uniforms: { uRelief: { value: carte }, uLampes: { value: lampes }, uNombre: { value: Math.min(80, c.lampes.length / 3) } },
      vertexShader: nuanceur.sommets,
      fragmentShader: nuanceur.fragments,
      depthTest: false,
      depthWrite: false,
    })
    const triangle = new THREE.BufferGeometry()
    triangle.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
    triangle.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
    const maillage = new THREE.Mesh(triangle, materiau)
    maillage.frustumCulled = false
    const scene = new THREE.Scene()
    scene.add(maillage)
    return {
      scene,
      vider: () => {
        carte.dispose()
        materiau.dispose()
        triangle.dispose()
        four = null
      },
    }
  }
  const oeil = new THREE.Camera()

  return {
    texture: cible.texture,
    /** Répond vrai une fois la carte dessinée ; à rappeler à chaque image d'ici là. */
    cuire(gl: THREE.WebGLRenderer) {
      four ??= allumer()
      if (!rendreDansTexture(gl, four.scene, oeil, cible)) return false
      four.vider()
      return true
    },
    dispose: () => {
      four?.vider()
      cible.dispose()
    },
  }
}
