import P5, { type Graphics } from "p5"
import type { Experience, Monter } from "../outils/contrat"
import { suivrePointeur } from "../outils/pointeur"
import { toile } from "../outils/toile"
import { composer, type Etoffe } from "./motifs"

type Metier = Experience & { retisser(): void; enregistrer(): void }

/** Côté du carreau de relief, en cases. Assez grand pour que l'œil ne voie pas la répétition. */
const CARREAU = 24

/** Le relief d'un tissage : un fil passe dessus, le suivant dessous. */
function tisserRelief(p: P5, cote: number) {
  const g = p.createGraphics(CARREAU * cote, CARREAU * cote)
  g.pixelDensity(1)
  const c = g.drawingContext
  p.randomSeed(7)
  for (let j = 0; j < CARREAU; j++) {
    for (let i = 0; i < CARREAU; i++) {
      const x = i * cote
      const y = j * cote
      const dessus = (i + j) % 2 === 0
      const fibre = p.random(-0.05, 0.05)
      const ombre = dessus ? c.createLinearGradient(x, y, x, y + cote) : c.createLinearGradient(x, y, x + cote, y)
      ombre.addColorStop(0, `rgba(255,255,255,${(dessus ? 0.17 : 0.05) + Math.max(0, fibre)})`)
      ombre.addColorStop(0.42, "rgba(255,255,255,0.02)")
      ombre.addColorStop(0.6, "rgba(0,0,0,0.05)")
      ombre.addColorStop(1, `rgba(0,0,0,${(dessus ? 0.34 : 0.4) + Math.max(0, -fibre)})`)
      c.fillStyle = ombre
      c.fillRect(x, y, cote, cote)
      if (!dessus) {
        c.fillStyle = "rgba(0,0,0,0.12)"
        c.fillRect(x, y, cote, cote)
      }
    }
  }
  return g
}

/** Dépose une duite (une ligne de trame) entre deux cases. */
function poser(g: Graphics, relief: CanvasPattern | null, p: P5, etoffe: Etoffe, cote: number, j: number, de: number, a: number) {
  const { largeur, cases, couleurs } = etoffe
  const base = j * largeur
  // Chaque fil a sa teinte : aucun bain de teinture n'est parfaitement égal.
  const bain = 0.9 + 0.2 * p.noise(j * 0.37, 3)
  g.noStroke()
  for (let i = de; i < a; ) {
    const v = cases[base + i]
    let fin = i + 1
    while (fin < a && cases[base + fin] === v) fin++
    const [r, vert, b] = couleurs[v]
    g.fill(r * bain, vert * bain, b * bain)
    g.rect(i * cote, j * cote, (fin - i) * cote, cote)
    i = fin
  }
  if (relief) {
    g.drawingContext.fillStyle = relief
    g.drawingContext.fillRect(de * cote, j * cote, (a - de) * cote, cote)
  }
}

/** Dans p5 1.11, `Graphics.remove()` lève une erreur : on rend la mémoire du canvas nous-mêmes. */
function liberer({ elt }: { elt: HTMLCanvasElement }) {
  elt.width = elt.height = 0
  elt.remove()
}

const monter: Monter<Metier> = (hote, { calme, leger }) =>
  new Promise((resoudre) => {
    let graine = Math.floor(Math.random() * 5000) * 5
    let actif = false

    new P5((p) => {
      let densite = 1
      let cote = 8
      let tissu: Graphics
      let relief: Graphics
      let motif: CanvasPattern | null = null
      let etoffe: Etoffe
      let centre = 0
      let temps = 0
      let faites = 0
      let fini = false
      const lueur = { x: 0.62, y: 0.36, force: 0, visee: 0 }

      const preparer = () => {
        const l = hote.clientWidth
        const h = hote.clientHeight
        densite = Math.min(window.devicePixelRatio || 1, 2)
        p.pixelDensity(densite)
        p.resizeCanvas(l, h, true)
        cote = Math.max(3, Math.round((leger ? 4 : 5) * densite))
        if (tissu) liberer(tissu)
        if (relief) liberer(relief)
        tissu = p.createGraphics(Math.round(l * densite), Math.round(h * densite))
        tissu.pixelDensity(1)
        relief = tisserRelief(p, cote)
        motif = tissu.drawingContext.createPattern(relief.elt, "repeat")
        // Avant la première étoffe : la chaîne seule, tendue sur le métier.
        tissu.background(18, 14, 18)
        for (let x = 0; x < tissu.width; x += cote) {
          tissu.noStroke()
          tissu.fill(236, 226, 206, 60 + 110 * p.noise(x * 0.11))
          tissu.rect(x + cote * 0.28, 0, cote * 0.44, tissu.height)
        }
      }

      const commencer = (x: number, y: number) => {
        const nx = Math.ceil(tissu.width / cote)
        const ny = Math.ceil(tissu.height / cote)
        centre = Math.min(ny - 1, Math.round(y * ny))
        etoffe = composer(graine, nx, ny, Math.round(x * nx), centre)
        temps = 0
        faites = 0
        fini = false
        if (calme) finir()
        else if (actif) p.loop()
      }

      const finir = () => {
        for (let j = 0; j < etoffe.hauteur; j++) poser(tissu, motif, p, etoffe, cote, j, 0, etoffe.largeur)
        fini = true
        p.redraw()
      }

      /** La k-ième duite, en partant du doigt : une en haut, une en bas. */
      const duite = (k: number) => {
        const { hauteur, largeur } = etoffe
        const entiere = Math.floor(k)
        for (let n = Math.floor(faites); n < entiere; n++) {
          if (centre - n >= 0) poser(tissu, motif, p, etoffe, cote, centre - n, 0, largeur)
          if (centre + n + 1 < hauteur) poser(tissu, motif, p, etoffe, cote, centre + n + 1, 0, largeur)
        }
        faites = entiere
        return centre - entiere < 0 && centre + entiere + 1 >= hauteur
      }

      p.setup = () => {
        p.pixelDensity(Math.min(window.devicePixelRatio || 1, 2))
        p.createCanvas(hote.clientWidth, hote.clientHeight)
        p.noLoop()
        preparer()
        commencer(0.46, 0.5)

        const oublier = suivrePointeur(hote, {
          bouger(point) {
            lueur.x = point.x
            lueur.y = point.y
            lueur.visee = 1
            if (actif && !calme) p.loop()
          },
          quitter: () => (lueur.visee = 0),
          toucher(point) {
            graine++
            commencer(point.x, point.y)
          },
        })

        resoudre({
          reprendre() {
            actif = true
            if (!calme) p.loop()
          },
          suspendre() {
            actif = false
            p.noLoop()
          },
          redimensionner() {
            preparer()
            commencer(0.5, 0.5)
            finir()
          },
          retisser() {
            graine++
            commencer(0.2 + Math.random() * 0.6, 0.2 + Math.random() * 0.6)
          },
          enregistrer() {
            const grand = Math.ceil(1800 / Math.min(etoffe.largeur, etoffe.hauteur))
            const g = p.createGraphics(etoffe.largeur * grand, etoffe.hauteur * grand)
            g.pixelDensity(1)
            const r = tisserRelief(p, grand)
            const m = g.drawingContext.createPattern(r.elt, "repeat")
            for (let j = 0; j < etoffe.hauteur; j++) poser(g, m, p, etoffe, grand, j, 0, etoffe.largeur)
            p.save(g, `etoffe-${graine}.png`)
            liberer(r)
            liberer(g)
          },
          detruire() {
            oublier()
            liberer(tissu)
            liberer(relief)
            p.remove()
          },
        })
      }

      p.draw = () => {
        const c = p.drawingContext
        const dt = Math.min(p.deltaTime / 1000, 0.05)
        const h = p.height
        const l = p.width
        const pas = cote / densite
        let tete = 0
        if (!fini) {
          temps += dt
          // Les premiers fils passent un par un, puis le métier s'emballe.
          tete = 3.4 * temps + 13 * temps ** 2.3
          fini = duite(tete)
        }
        c.globalCompositeOperation = "source-over"
        p.image(tissu, 0, 0, l, h)

        if (!fini) {
          const part = tete % 1
          const haut = (centre - faites) * pas
          const bas = (centre + faites + 1) * pas
          const sens = faites % 2 === 0
          c.globalCompositeOperation = "lighter"
          // Le front du tissage est incandescent, puis il refroidit.
          const braise = Math.min(h * 0.2, 10 + temps * 60)
          for (const [y, dir] of [[haut, 1], [bas, -1]]) {
            const chaleur = c.createLinearGradient(0, y, 0, y + dir * braise)
            chaleur.addColorStop(0, "rgba(255,120,40,0.85)")
            chaleur.addColorStop(0.25, "rgba(255,81,20,0.42)")
            chaleur.addColorStop(1, "rgba(255,81,20,0)")
            c.fillStyle = chaleur
            c.fillRect(0, Math.min(y, y + dir * braise), l, braise)
            // Le fil qui entre et sa navette.
            const x = (sens ? part : 1 - part) * l
            c.fillStyle = "rgba(255,226,190,0.95)"
            const yf = y - (dir > 0 ? pas : 0)
            c.fillRect(sens ? 0 : x, yf + pas * 0.2, sens ? x : l - x, pas * 0.6)
            if (temps < 1.4) {
              p.noStroke()
              p.fill(255, 240, 220)
              p.ellipse(x, yf + pas / 2, 44, 9)
            }
          }
          c.globalCompositeOperation = "source-over"
        }

        // Un reflet doux suit le pointeur, comme sur du velours.
        lueur.force += (lueur.visee - lueur.force) * Math.min(1, dt * 6)
        const rayon = Math.max(l, h) * 0.55
        const x = lueur.x * l
        const y = lueur.y * h
        const velours = c.createRadialGradient(x, y, 0, x, y, rayon)
        const f = 0.16 + 0.3 * lueur.force
        velours.addColorStop(0, `rgba(255,236,214,${f})`)
        velours.addColorStop(0.5, `rgba(255,220,190,${f * 0.25})`)
        velours.addColorStop(1, "rgba(10,0,20,0.42)")
        c.globalCompositeOperation = "soft-light"
        c.fillStyle = velours
        c.fillRect(0, 0, l, h)
        c.globalCompositeOperation = "source-over"

        // Rien ne bouge plus : inutile de redessiner.
        if (fini && Math.abs(lueur.visee - lueur.force) < 0.004) p.noLoop()
      }
    }, hote)
  })

const Etoffe = toile(monter, "Étoffe. Espace pour en tisser une autre.", [
  { nom: "Enregistrer l'étoffe", agir: (metier) => metier.enregistrer() },
])
export default Etoffe
