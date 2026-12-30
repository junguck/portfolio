import { creerBoucle, creerDensite } from "../outils/boucle"
import type { Monter } from "../outils/contrat"
import { suivrePointeur } from "../outils/pointeur"
import { toile } from "../outils/toile"
import { FRAGMENTS, SOMMETS } from "./shader"

function compiler(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) throw new Error("Shader impossible à créer")
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  return shader
}

const monter: Monter = async (hote, { calme, leger, nuit }) => {
  const canvas = document.createElement("canvas")
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" })
  if (!gl) throw new Error("WebGL2 absent")

  const programme = gl.createProgram()
  const sommets = compiler(gl, gl.VERTEX_SHADER, SOMMETS)
  const fragments = compiler(gl, gl.FRAGMENT_SHADER, FRAGMENTS)
  gl.attachShader(programme, sommets)
  gl.attachShader(programme, fragments)
  gl.linkProgram(programme)

  // Compilation en arrière-plan quand le navigateur sait le faire : la page ne se fige pas.
  const parallele = gl.getExtension("KHR_parallel_shader_compile")
  if (parallele) {
    while (!gl.getProgramParameter(programme, parallele.COMPLETION_STATUS_KHR)) {
      await new Promise((suite) => setTimeout(suite, 16))
    }
  }
  if (!gl.getProgramParameter(programme, gl.LINK_STATUS)) {
    throw new Error(gl.getShaderInfoLog(fragments) || gl.getProgramInfoLog(programme) || "Shader refusé")
  }
  gl.useProgram(programme)
  const u = (nom: string) => gl.getUniformLocation(programme, nom)
  const uniformes = {
    taille: u("uTaille"),
    avance: u("uAvance"),
    soleil: u("uSoleil"),
    regard: u("uRegard"),
    elan: u("uElan"),
    nuit: u("uNuit"),
    grain: u("uGrain"),
    rayons: u("uRayons"),
  }
  hote.append(canvas)

  const vise = { x: 0.3, y: 0.52 }
  const soleil = { x: 0.3, y: 0.52 }
  let avance = 1.2
  let elan = 0
  let presse = false
  let ombre = nuit ? 1 : 0
  let ombreVisee = ombre
  let image = 0

  const tailler = (densite: number) => {
    canvas.width = Math.max(2, Math.round(hote.clientWidth * densite))
    canvas.height = Math.max(2, Math.round(hote.clientHeight * densite))
    gl.viewport(0, 0, canvas.width, canvas.height)
  }
  const ecran = window.devicePixelRatio || 1
  const depart = leger ? Math.min(ecran, 1.5) : Math.min(Math.max(ecran, 1.5), 2)
  const densite = creerDensite(depart, 0.6, tailler)
  tailler(depart)

  const dessiner = () => {
    // De gauche à droite, le soleil tourne autour du couloir ; de haut en bas, il descend.
    const azimut = (soleil.x - 0.5) * 2.15
    const hauteur = 0.2 + (1 - soleil.y) * 0.85
    const c = Math.cos(hauteur)
    gl.uniform2f(uniformes.taille, canvas.width, canvas.height)
    gl.uniform1f(uniformes.avance, avance % 4200)
    gl.uniform3f(uniformes.soleil, Math.cos(azimut) * c, Math.sin(hauteur), -Math.sin(azimut) * c - 1e-3)
    gl.uniform2f(uniformes.regard, (soleil.x - 0.5) * 2 + Math.sin(avance * 0.9) * 0.06, Math.sin(avance * 1.8) * 0.12)
    gl.uniform1f(uniformes.elan, elan)
    gl.uniform1f(uniformes.nuit, ombre)
    gl.uniform1f(uniformes.grain, calme ? 0 : (image++ % 64) * 5.588238)
    gl.uniform1i(uniformes.rayons, leger ? 7 : 14)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  const boucle = creerBoucle((dt) => {
    const suivre = 1 - Math.exp(-4.5 * dt)
    soleil.x += (vise.x - soleil.x) * suivre
    soleil.y += (vise.y - soleil.y) * suivre
    elan += ((presse ? 1 : 0) - elan) * (1 - Math.exp(-(presse ? 2.2 : 3) * dt))
    ombre += (ombreVisee - ombre) * suivre
    avance += (0.62 + elan * 6.5) * dt
    densite.mesurer(dt)
    dessiner()
  })

  const oublier = suivrePointeur(hote, {
    bouger(p) {
      vise.x = p.x
      vise.y = p.y
      if (calme) {
        soleil.x = p.x
        soleil.y = p.y
        dessiner()
      }
    },
    appuyer: () => (presse = true),
    relacher: () => (presse = false),
  })

  dessiner()
  return {
    reprendre: () => !calme && boucle.demarrer(),
    suspendre: boucle.arreter,
    redimensionner() {
      tailler(densite.valeur)
      dessiner()
    },
    eclairer(n) {
      ombreVisee = n ? 1 : 0
      if (calme) {
        ombre = ombreVisee
        dessiner()
      }
    },
    detruire() {
      boucle.arreter()
      oublier()
      gl.deleteShader(sommets)
      gl.deleteShader(fragments)
      gl.deleteProgram(programme)
      gl.getExtension("WEBGL_lose_context")?.loseContext()
      canvas.remove()
    },
  }
}

const Couloir = toile(monter, "Couloir. Flèches pour déplacer le soleil.")
export default Couloir
