import * as THREE from "three"

/** Le « X » de l'application : deux diagonales doubles, blanche et bleue. Repère de 188 × 175. */
export const GLYPHE: { points: [number, number][]; bleu: boolean }[] = [
  { bleu: false, points: [[0, 0], [24, 0], [79, 73], [67, 88]] },
  { bleu: true, points: [[34, 0], [55, 0], [96, 54], [85, 68]] },
  { bleu: true, points: [[134, 0], [155, 0], [24, 175], [0, 175]] },
  { bleu: false, points: [[166, 0], [188, 0], [55, 175], [33, 175]] },
  { bleu: false, points: [[111, 101], [123, 86], [188, 175], [165, 175]] },
  { bleu: true, points: [[93, 122], [105, 108], [156, 175], [134, 175]] },
]

const L = 2048
const H = 1024
const CIEL = "#7FD7FF"

/**
 * Barre d'état (moitié haute) et barre de navigation (moitié basse) de l'application, posées à plat sur l'écran.
 * Repris des maquettes : Foot, Meet, X, Pro, Moi.
 */
export function creerInterface() {
  const toile = document.createElement("canvas")
  toile.width = L
  toile.height = H
  const c = toile.getContext("2d", { willReadFrequently: true })!
  const texture = new THREE.CanvasTexture(toile)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8

  const dessiner = () => {
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, L, H)
    c.textAlign = "center"
    c.textBaseline = "middle"
    c.lineJoin = "round"
    c.lineCap = "round"

    // barre d'état : 20 × 2,55 unités, le haut de l'écran en haut
    c.setTransform(L / 20, 0, 0, 512 / 2.55, L / 2, 0)
    c.fillStyle = "#000"
    c.beginPath()
    c.roundRect(-2.35, 0.55, 4.7, 1.16, 0.58)
    c.fill()
    c.fillStyle = "#FFF"
    c.font = "600 0.86px 'Instrument Sans Variable', sans-serif"
    c.fillText("19:42", -5.9, 1.15)
    for (let i = 0; i < 4; i++) c.fillRect(4.7 + i * 0.24, 1.38 - i * 0.13, 0.15, 0.13 + i * 0.13)
    c.lineWidth = 0.06
    c.strokeStyle = "#FFF"
    c.beginPath()
    c.roundRect(6.1, 0.86, 1.05, 0.54, 0.16)
    c.stroke()
    c.fillRect(6.2, 0.96, 0.66, 0.34)

    // barre du bas : 20 × 3,7 unités
    c.setTransform(L / 20, 0, 0, 512 / 3.7, L / 2, 512)
    c.fillStyle = "rgba(15,15,19,.94)"
    c.fillRect(-10, 0.55, 20, 3.2)
    c.fillStyle = "rgba(255,255,255,.16)"
    c.fillRect(-10, 0.55, 20, 0.035)
    c.lineWidth = 0.1
    const etiquette = (nom: string, x: number, couleur: string) => {
      c.fillStyle = couleur
      c.font = "600 0.56px 'Instrument Sans Variable', sans-serif"
      c.fillText(nom, x, 2.32)
      c.strokeStyle = couleur
    }
    const y = 1.45
    // ballon
    etiquette("Foot", -7.9, "#3BE07B")
    c.beginPath()
    c.arc(-7.9, y, 0.46, 0, 7)
    c.stroke()
    c.beginPath()
    for (let i = 0; i < 5; i++) c.lineTo(-7.9 + 0.19 * Math.sin(i * 1.2566), y - 0.19 * Math.cos(i * 1.2566))
    c.closePath()
    c.stroke()
    for (let i = 0; i < 5; i++) {
      c.moveTo(-7.9 + 0.19 * Math.sin(i * 1.2566), y - 0.19 * Math.cos(i * 1.2566))
      c.lineTo(-7.9 + 0.44 * Math.sin(i * 1.2566), y - 0.44 * Math.cos(i * 1.2566))
    }
    c.stroke()
    // cœur
    etiquette("Meet", -4.1, "#FF7BB3")
    c.beginPath()
    c.moveTo(-4.1, y + 0.45)
    c.bezierCurveTo(-5.1, y - 0.2, -4.5, y - 0.75, -4.1, y - 0.22)
    c.bezierCurveTo(-3.7, y - 0.75, -3.1, y - 0.2, -4.1, y + 0.45)
    c.stroke()
    // mallette
    etiquette("Pro", 4.1, CIEL)
    c.beginPath()
    c.roundRect(3.62, y - 0.28, 0.96, 0.72, 0.08)
    c.moveTo(3.62, y + 0.06)
    c.lineTo(4.58, y + 0.06)
    c.roundRect(3.88, y - 0.48, 0.44, 0.2, 0.05)
    c.stroke()
    // personne
    etiquette("Moi", 7.9, "#F4F4F6")
    c.beginPath()
    c.arc(7.9, y - 0.2, 0.22, 0, 7)
    c.moveTo(7.46, y + 0.44)
    c.bezierCurveTo(7.46, y - 0.02, 8.34, y - 0.02, 8.34, y + 0.44)
    c.stroke()
    // tuile centrale
    c.fillStyle = "#0B0B0E"
    c.beginPath()
    c.roundRect(-1.5, 0.05, 3, 2.9, 0.75)
    c.fill()
    c.lineWidth = 0.07
    c.strokeStyle = "rgba(255,255,255,.22)"
    c.stroke()
    for (const { points, bleu } of GLYPHE) {
      c.fillStyle = bleu ? CIEL : "#FFF"
      c.beginPath()
      for (const [px, py] of points) c.lineTo((px - 94) / 106, 1.5 + (py - 87.5) / 106)
      c.fill()
    }
    texture.needsUpdate = true
  }

  dessiner()
  let vivant = true
  void Promise.all(["600 20px 'Instrument Sans Variable'"].map((f) => document.fonts.load(f))).then(() => vivant && dessiner())

  return {
    texture,
    dispose() {
      vivant = false
      texture.dispose()
    },
  }
}
