import { SHUN_SYMBOL } from "../../ui/glyphs"

/** Une figure peinte sur un petit canvas : plus un pixel est clair, plus il attire de grains. */
export type Figure = (c: CanvasRenderingContext2D, l: number, h: number) => void

const LUMIERE = ["#ea3b06", "#ff5416", "#fe7d3b", "#fec791", "#fff0da"]

function degrade(c: CanvasRenderingContext2D, haut: number, bas: number) {
  const g = c.createLinearGradient(0, haut, 0, bas)
  LUMIERE.forEach((teinte, i) => g.addColorStop(i / (LUMIERE.length - 1), teinte))
  return g
}

/** La porte des affiches : battant entrouvert, lumière qui coule sur le sol. */
const porte: Figure = (c, l, h) => {
  const u = Math.min(h / 640, l / 470)
  const cx = l / 2 + 8 * u
  const sol = h * 0.72
  const r = 98 * u
  const naissance = sol - 262 * u
  const haut = naissance - r

  const nappe = c.createLinearGradient(0, sol, 0, h)
  nappe.addColorStop(0, "rgba(255,150,70,0.85)")
  nappe.addColorStop(1, "rgba(234,59,6,0)")
  c.fillStyle = nappe
  c.beginPath()
  c.moveTo(cx - 20 * u, sol + 3 * u)
  c.lineTo(cx + r, sol + 3 * u)
  c.lineTo(cx + 260 * u, h)
  c.lineTo(cx - 70 * u, h)
  c.fill()

  c.fillStyle = degrade(c, haut, sol)
  c.beginPath()
  c.moveTo(cx - r, sol)
  c.lineTo(cx - r, naissance)
  c.arc(cx, naissance, r, Math.PI, 0)
  c.lineTo(cx + r, sol)
  c.fill()
  // L'encadrement, à peine éclairé.
  c.strokeStyle = "rgba(255,81,20,0.55)"
  c.lineWidth = 2.5 * u
  c.strokeRect(cx - 178 * u, haut - 62 * u, 356 * u, sol - haut + 62 * u)
  // Le battant : une masse sans grains, avec une arête de lumière.
  c.fillStyle = "#000"
  c.beginPath()
  c.moveTo(cx - r - 2 * u, sol + 2 * u)
  c.lineTo(cx - r - 2 * u, naissance - 40 * u)
  c.quadraticCurveTo(cx - r * 0.72, haut - 14 * u, cx - 8 * u, haut - 20 * u)
  c.lineTo(cx - 8 * u, sol + 34 * u)
  c.closePath()
  c.fill()
  c.fillStyle = "#ffd9ae"
  c.fillRect(cx - 10 * u, haut - 18 * u, 4 * u, sol - haut + 50 * u)
  c.beginPath()
  c.arc(cx - 30 * u, naissance + 130 * u, 5 * u, 0, 7)
  c.fill()
}

const mot = (texte: string): Figure => (c, l, h) => {
  c.font = `900 condensed 200px "Anybody Variable", Impact, sans-serif`
  const large = c.measureText(texte).width
  const corps = Math.min((l * 0.8) / large, (h * 0.62) / 150) * 200
  c.font = `900 condensed ${corps}px "Anybody Variable", Impact, sans-serif`
  c.textAlign = "center"
  c.textBaseline = "alphabetic"
  const base = h / 2 + corps * 0.36
  c.fillStyle = degrade(c, base - corps * 0.75, base)
  c.fillText(texte, l / 2, base)
}

const symbole: Figure = (c, l, h) => {
  const e = (Math.min(l, h) * 0.66) / 700
  c.translate(l / 2 - 350 * e, h / 2 - 330 * e)
  c.scale(e, e)
  c.fillStyle = degrade(c, 0, 700)
  c.fill(new Path2D(SHUN_SYMBOL), "evenodd")
}

export const FIGURES: Figure[] = [porte, mot("Entrez"), symbole]
