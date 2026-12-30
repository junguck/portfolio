import { Mesh, Program, Renderer, RenderTarget, Triangle } from "ogl"
import { creerBoucle, creerDensite } from "../outils/boucle"
import type { Monter } from "../outils/contrat"
import { suivrePointeur, type Point } from "../outils/pointeur"
import { toile } from "../outils/toile"
import { PIECE, SOMMETS, VAGUES } from "./shaders"

/** Étendue de l'eau simulée, en unités de la scène (doit rester égale à DOMAINE dans le shader). */
const DOMAINE = [10, 9] as const
const PAS = 1 / 90

type Trait = { de: [number, number]; a: [number, number]; force: number; rayon: number }

const monter: Monter = (hote, { calme, leger, nuit }) => {
  const depart = Math.min(window.devicePixelRatio || 1, leger ? 1.5 : 2)
  const moteur = new Renderer({ dpr: depart, alpha: false, antialias: false, depth: false, powerPreference: "high-performance", webgl: 2 })
  const { gl } = moteur
  if (!moteur.isWebgl2) throw new Error("WebGL2 absent")
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("Texture flottante absente")
  hote.append(gl.canvas)

  // OGL type son contexte en WebGL 1 ; les constantes du demi-flottant viennent de WebGL 2.
  const { HALF_FLOAT, RGBA16F } = WebGL2RenderingContext
  const n = leger ? 192 : 320
  const cible = () =>
    new RenderTarget(gl, {
      width: n,
      height: n,
      type: HALF_FLOAT,
      format: gl.RGBA,
      internalFormat: RGBA16F,
      minFilter: gl.LINEAR,
      magFilter: gl.LINEAR,
      depth: false,
    })
  let lue = cible()
  let ecrite = cible()
  const geometrie = new Triangle(gl)
  const vagues = new Program(gl, {
    vertex: SOMMETS,
    fragment: VAGUES,
    depthTest: false,
    uniforms: {
      uEau: { value: lue.texture },
      uTexel: { value: [1 / n, 1 / n] },
      uTrait: { value: [0, 0, 0, 0] },
      uForce: { value: 0 },
      uRayon: { value: 0.01 },
    },
  })
  const piece = new Program(gl, {
    vertex: SOMMETS,
    fragment: PIECE,
    depthTest: false,
    uniforms: {
      uEau: { value: lue.texture },
      uTaille: { value: [1, 1] },
      uOeil: { value: [0, 1.75, 8.2] },
      uPlongee: { value: 0.1 },
      uFocale: { value: 2.3 },
      uCadre: { value: 1 },
      uNuit: { value: nuit ? 1 : 0 },
      uTemps: { value: 0 },
    },
  })
  const surface = new Mesh(gl, { geometry: geometrie, program: vagues })
  const image = new Mesh(gl, { geometry: geometrie, program: piece })

  const file: Trait[] = []
  let dernier: [number, number] | null = null
  let reste = 0
  let goutte = 0.6
  let nuitVisee = nuit ? 1 : 0

  const tailler = (densite: number) => {
    moteur.dpr = densite
    moteur.setSize(hote.clientWidth, hote.clientHeight)
    const l = gl.canvas.width
    const h = gl.canvas.height
    piece.uniforms.uTaille.value = [l, h]
    piece.uniforms.uCadre.value = Math.min(h, l * 1.12)
  }
  const densite = creerDensite(depart, 0.7, tailler)

  /** Où le doigt touche l'eau : même caméra que dans le shader. */
  const surEau = (point: Point): [number, number] | null => {
    const [l, h] = piece.uniforms.uTaille.value as [number, number]
    const cadre = piece.uniforms.uCadre.value as number
    const f = piece.uniforms.uFocale.value as number
    const a = piece.uniforms.uPlongee.value as number
    const [, oy, oz] = piece.uniforms.uOeil.value as [number, number, number]
    const x = ((point.x * 2 - 1) * l) / cadre
    const y = ((1 - point.y * 2) * h) / cadre
    const dy = y * Math.cos(a) - f * Math.sin(a)
    const dz = -f * Math.cos(a) - y * Math.sin(a)
    if (dy >= -0.01) return null
    const t = -oy / dy
    const z = oz + dz * t
    return z < 0 ? null : [(x * t) / DOMAINE[0] + 0.5, z / DOMAINE[1]]
  }

  const avancer = () => {
    const trait = file.shift()
    vagues.uniforms.uForce.value = trait?.force ?? 0
    if (trait) {
      vagues.uniforms.uTrait.value = [...trait.de, ...trait.a]
      vagues.uniforms.uRayon.value = trait.rayon
    }
    vagues.uniforms.uEau.value = lue.texture
    moteur.render({ scene: surface, target: ecrite, clear: false })
    ;[lue, ecrite] = [ecrite, lue]
  }
  const dessiner = () => {
    piece.uniforms.uEau.value = lue.texture
    moteur.render({ scene: image, clear: false })
  }
  const lacher = (ou: [number, number], force: number) => file.push({ de: ou, a: ou, force, rayon: 0.014 })

  const boucle = creerBoucle((dt, temps) => {
    goutte -= dt
    if (goutte < 0) {
      goutte = 1.8 + Math.random() * 2.4
      lacher([0.5 + (Math.random() - 0.5) * 0.36, 0.08 + Math.random() * 0.5], 0.05)
    }
    reste = Math.min(reste + dt, PAS * 5)
    while (reste >= PAS) {
      avancer()
      reste -= PAS
    }
    piece.uniforms.uTemps.value = temps
    piece.uniforms.uNuit.value += (nuitVisee - piece.uniforms.uNuit.value) * (1 - Math.exp(-5 * dt))
    densite.mesurer(dt)
    dessiner()
  })

  const fige = () => {
    for (let i = 0; i < 46; i++) avancer()
    dessiner()
  }

  const oublier = suivrePointeur(hote, {
    bouger(point) {
      if (calme) return
      const ici = surEau(point)
      if (ici && dernier) {
        const vitesse = Math.hypot(ici[0] - dernier[0], ici[1] - dernier[1])
        if (vitesse > 0.0008 && file.length < 24) file.push({ de: dernier, a: ici, force: Math.min(0.022, 0.004 + vitesse * 0.5), rayon: 0.011 })
      }
      dernier = ici
    },
    toucher(point) {
      lacher(surEau(point) ?? [0.5, 0.15], 0.13)
      if (calme) fige()
    },
    quitter: () => (dernier = null),
  })

  tailler(depart)
  for (const c of [lue, ecrite]) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.buffer)
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
  }
  moteur.state.framebuffer = null
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  lacher([0.54, 0.3], 0.12)
  fige()

  return {
    reprendre: () => !calme && boucle.demarrer(),
    suspendre: boucle.arreter,
    redimensionner() {
      tailler(densite.valeur)
      dessiner()
    },
    eclairer(n2) {
      nuitVisee = n2 ? 1 : 0
      if (calme) {
        piece.uniforms.uNuit.value = nuitVisee
        dessiner()
      }
    },
    detruire() {
      boucle.arreter()
      oublier()
      geometrie.remove()
      vagues.remove()
      piece.remove()
      gl.getExtension("WEBGL_lose_context")?.loseContext()
      gl.canvas.remove()
    },
  }
}

const Flaque = toile(monter, "Flaque. Espace pour faire tomber une goutte.")
export default Flaque
