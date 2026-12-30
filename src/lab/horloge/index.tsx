import { animate, stagger, utils } from "animejs"
import type { Monter, Experience } from "../outils/contrat"
import { suivrePointeur } from "../outils/pointeur"
import { toile } from "../outils/toile"

const COLONNES = 19
const RANGEES = 9
const CHIFFRES = [
  "111101101101111",
  "010110010010111",
  "111001111100111",
  "111001111001111",
  "101101111001001",
  "111100111001111",
  "111100111101111",
  "111001001001001",
  "111101111101111",
  "111101111001111",
]
/** Colonne de gauche des quatre chiffres. */
const DEPARTS = [1, 5, 11, 15]
const DEUX_POINTS = [3, 5].map((rangee) => rangee * COLONNES + 9)

const heure = new Intl.DateTimeFormat("fr-FR", { timeZone: "Africa/Douala", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })

function portesOuvertes() {
  const ouvertes = new Array<boolean>(COLONNES * RANGEES).fill(false)
  const chiffres = heure.format(new Date()).replace(/\D/g, "")
  DEPARTS.forEach((depart, n) => {
    ;[...CHIFFRES[Number(chiffres[n])]].forEach((plein, k) => {
      if (plein === "1") ouvertes[(2 + Math.floor(k / 3)) * COLONNES + depart + (k % 3)] = true
    })
  })
  for (const i of DEUX_POINTS) ouvertes[i] = true
  return ouvertes
}

const SVG = "http://www.w3.org/2000/svg"
const OUVERTE = { scaleX: 0.13, skewY: -9 }
const FERMEE = { scaleX: 1, skewY: 0 }

type Pendule = Experience & { rejouer(): void }

const monter: Monter<Pendule> = (hote, { calme }) => {
  const svg = document.createElementNS(SVG, "svg")
  svg.setAttribute("class", "labo-horloge")
  hote.append(svg)
  let battants: SVGPathElement[] = []
  let ouvertes = portesOuvertes()
  let minuterie = 0
  let minute = heure.format(new Date())
  let occupee = 0
  let survolee = -1

  const batir = () => {
    utils.remove(battants)
    const l = hote.clientWidth
    const h = hote.clientHeight
    const cl = l / COLONNES
    const ch = h / RANGEES
    const demi = cl * 0.37
    const haut = Math.min(ch * 0.8, demi * 2 * 2.1)
    const arche = `M${-demi} ${haut / 2}V${-haut / 2 + demi}A${demi} ${demi} 0 0 1 ${demi} ${-haut / 2 + demi}V${haut / 2}Z`
    svg.setAttribute("viewBox", `0 0 ${l} ${h}`)
    svg.innerHTML =
      `<defs><linearGradient id="labo-braise" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ea3b06"/><stop offset=".45" stop-color="#ff5416"/><stop offset=".78" stop-color="#fe7d3b"/><stop offset="1" stop-color="#fec791"/></linearGradient></defs>` +
      ouvertes
        .map((_, i) => {
          const x = ((i % COLONNES) + 0.5) * cl
          const y = (Math.floor(i / COLONNES) + 0.5) * ch
          return `<g transform="translate(${x} ${y})"><path d="${arche}" fill="url(#labo-braise)"/><path class="labo-vantail" d="${arche}"/></g>`
        })
        .join("")
    battants = [...svg.querySelectorAll<SVGPathElement>(".labo-vantail")]
    utils.set(battants, { scaleX: (_: unknown, i = 0) => etat(i).scaleX, skewY: (_: unknown, i = 0) => etat(i).skewY })
  }
  const etat = (i: number) => (ouvertes[i] ? OUVERTE : FERMEE)

  /** Une vague part d'une porte : tout s'ouvre, puis seules restent ouvertes celles qui donnent l'heure. */
  const vague = (depuis: number, tout: boolean) => {
    ouvertes = portesOuvertes()
    if (calme) {
      batir()
      return
    }
    occupee = performance.now() + (tout ? 1900 : 900)
    const retard = stagger(tout ? 62 : 34, { grid: [COLONNES, RANGEES], from: depuis })
    const fin = { duration: 620, ease: "inOutQuart" }
    animate(battants, {
      scaleX: [
        ...(tout ? [{ to: OUVERTE.scaleX, duration: 380, ease: "outQuart" }] : []),
        { to: (_: unknown, i = 0) => etat(i).scaleX, ...fin },
      ],
      skewY: [
        ...(tout ? [{ to: OUVERTE.skewY, duration: 380, ease: "outQuart" }] : []),
        { to: (_: unknown, i = 0) => etat(i).skewY, ...fin },
      ],
      delay: retard,
    })
  }

  const battre = () => {
    const nouvelle = heure.format(new Date())
    if (nouvelle !== minute) {
      minute = nouvelle
      vague(4 * COLONNES + 9, false)
      return
    }
    if (calme || performance.now() < occupee) return
    // Les deux points battent la seconde.
    animate(DEUX_POINTS.map((i) => battants[i]), {
      scaleX: [{ to: 0.62, duration: 180, ease: "outQuad" }, { to: OUVERTE.scaleX, duration: 520, ease: "outQuart" }],
    })
  }

  const porteSous = (x: number, y: number) =>
    Math.min(RANGEES - 1, Math.floor(y * RANGEES)) * COLONNES + Math.min(COLONNES - 1, Math.floor(x * COLONNES))

  const oublier = suivrePointeur(hote, {
    bouger(p) {
      const i = porteSous(p.x, p.y)
      if (i === survolee || calme) return
      survolee = i
      if (ouvertes[i] || performance.now() < occupee) return
      animate(battants[i], {
        scaleX: [{ to: 0.35, duration: 200, ease: "outQuad" }, { to: 1, duration: 800, ease: "outBounce" }],
        skewY: [{ to: -6, duration: 200, ease: "outQuad" }, { to: 0, duration: 800, ease: "outBounce" }],
      })
    },
    toucher: (p) => vague(porteSous(p.x, p.y), true),
  })

  batir()
  let premiere = true
  return {
    reprendre() {
      battre()
      window.clearInterval(minuterie)
      minuterie = window.setInterval(battre, 1000)
      if (premiere && !calme) vague(4 * COLONNES, true)
      premiere = false
    },
    suspendre: () => window.clearInterval(minuterie),
    redimensionner: batir,
    rejouer: () => vague(4 * COLONNES + 9, true),
    detruire() {
      window.clearInterval(minuterie)
      oublier()
      utils.remove(battants)
      svg.remove()
    },
  }
}

const Horloge = toile(monter, "Horloge à l'heure de Yaoundé. Espace pour lancer une vague.", [
  { nom: "Rejouer la vague", agir: (horloge) => horloge.rejouer() },
])
export default Horloge
