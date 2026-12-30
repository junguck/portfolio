import * as THREE from "three"

/** Triangle plein écran qui affiche une scène déjà rendue, avec le ton et l'espace colorimétrique de sortie. */
export function creerEcran() {
  const materiau = new THREE.ShaderMaterial({
    uniforms: {
      carte: { value: null as THREE.Texture | null },
      /** 0 : le monde n'est qu'une couleur ; 1 : on le voit entièrement */
      voile: { value: 1 },
      fond: { value: new THREE.Color() },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D carte; uniform float voile; uniform vec3 fond;
      varying vec2 vUv;
      void main() {
        gl_FragColor = vec4(mix(fond, texture2D(carte, vUv).rgb, voile), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    depthTest: false,
    depthWrite: false,
  })
  const geometrie = new THREE.BufferGeometry()
  geometrie.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  geometrie.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
  const maillage = new THREE.Mesh(geometrie, materiau)
  maillage.frustumCulled = false
  maillage.renderOrder = -1000
  return maillage
}

/** Cible de rendu HDR, anticrénelée. */
export function creerCible(tier: "high" | "low") {
  return new THREE.WebGLRenderTarget(4, 4, {
    type: THREE.HalfFloatType,
    samples: tier === "high" ? 4 : 2,
    depthBuffer: true,
  })
}

/** Densité de pixels maximale, par palier. */
export const DPR: Record<"high" | "low", [number, number]> = { high: [1, 1.5], low: [1, 1.25] }

/** Réglages communs du moteur : couleurs de marque fidèles (tone mapping « Neutral »). */
export function reglerMoteur(gl: THREE.WebGLRenderer) {
  gl.toneMapping = THREE.NeutralToneMapping
  gl.toneMappingExposure = 1
  gl.outputColorSpace = THREE.SRGBColorSpace
  gl.autoClear = true
}

let enCours = 0

/** Reste-t-il des nuanceurs en préparation ? */
export const compilation = () => enCours > 0

/**
 * Prépare les nuanceurs d'une scène sans figer la page. La cible compte : un programme destiné
 * à une texture n'est pas le même que celui destiné à l'écran.
 */
export function compiler(gl: THREE.WebGLRenderer, scene: THREE.Object3D, camera: THREE.Camera, cible: THREE.WebGLRenderTarget) {
  const avant = gl.getRenderTarget()
  gl.setRenderTarget(cible)
  const matieres = gl.compile(scene, camera)
  gl.setRenderTarget(avant)
  enCours++
  const limite = performance.now() + 20000
  return new Promise<void>((fin) => {
    const voir = () => {
      for (const m of matieres) {
        // Une matière libérée entre-temps n'a plus de programme : elle ne retient personne.
        const { currentProgram } = gl.properties.get(m) as { currentProgram?: { isReady(): boolean } }
        if (!currentProgram || currentProgram.isReady()) matieres.delete(m)
      }
      if (matieres.size && performance.now() < limite) return void setTimeout(voir, 20)
      enCours--
      fin()
    }
    setTimeout(voir, 10)
  })
}

const suivis = new WeakMap<THREE.Object3D, { prete: boolean }>()

/** Rendu dans une texture qui n'attend jamais : tant que le nuanceur se prépare, il ne dessine rien et répond faux. */
export function rendreDansTexture(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, cible: THREE.WebGLRenderTarget) {
  const suivi = suivis.get(scene)
  if (!suivi) {
    const nouveau = { prete: false }
    suivis.set(scene, nouveau)
    void compiler(gl, scene, camera, cible).then(() => void (nouveau.prete = true))
    return false
  }
  if (!suivi.prete) return false
  const avant = gl.getRenderTarget()
  gl.setRenderTarget(cible)
  gl.render(scene, camera)
  gl.setRenderTarget(avant)
  return true
}
