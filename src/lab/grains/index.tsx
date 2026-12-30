import { Container, Particle, ParticleContainer, Sprite, Texture, WebGLRenderer } from "pixi.js"
import { creerBoucle } from "../outils/boucle"
import type { Monter } from "../outils/contrat"
import { suivrePointeur } from "../outils/pointeur"
import { toile } from "../outils/toile"
import { FIGURES } from "./figures"

const FOND = 0x0b0504

function peindre(l: number, h: number, dessin: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(l))
  canvas.height = Math.max(1, Math.round(h))
  const c = canvas.getContext("2d", { willReadFrequently: true })
  if (!c) throw new Error("Canvas 2D absent")
  dessin(c)
  return canvas
}

const monter: Monter = async (hote, { calme, leger }) => {
  await document.fonts.load('900 200px "Anybody Variable"')
  const rendu = new WebGLRenderer()
  await rendu.init({
    width: hote.clientWidth,
    height: hote.clientHeight,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    autoDensity: true,
    antialias: false,
    background: FOND,
    powerPreference: "high-performance",
    skipExtensionImports: true,
  })
  hote.append(rendu.canvas)

  const nombre = leger ? 14000 : 30000
  const point = Texture.from(
    peindre(16, 16, (c) => {
      const g = c.createRadialGradient(8, 8, 0, 8, 8, 8)
      g.addColorStop(0, "#fff")
      g.addColorStop(0.35, "rgba(255,255,255,0.75)")
      g.addColorStop(1, "rgba(255,255,255,0)")
      c.fillStyle = g
      c.fillRect(0, 0, 16, 16)
    }),
  )

  const scene = new Container()
  const halo = new Sprite(Texture.EMPTY)
  halo.blendMode = "add"
  const nuee = new ParticleContainer({ texture: point, dynamicProperties: { position: true, color: false } })
  nuee.blendMode = "add"
  scene.addChild(halo, nuee)

  const px = new Float32Array(nombre)
  const py = new Float32Array(nombre)
  const vx = new Float32Array(nombre)
  const vy = new Float32Array(nombre)
  const tx = new Float32Array(nombre)
  const ty = new Float32Array(nombre)
  const raideur = new Float32Array(nombre)
  const phase = new Float32Array(nombre)
  const grains: Particle[] = []
  for (let i = 0; i < nombre; i++) {
    const taille = 0.12 + 0.16 * Math.random() ** 3
    raideur[i] = 14 + Math.random() * 26
    phase[i] = Math.random() * 6.283
    const grain = new Particle({ texture: point, scaleX: taille, scaleY: taille, anchorX: 0.5, anchorY: 0.5, alpha: 0.35 + Math.random() * 0.65 })
    grains.push(grain)
  }
  nuee.particleChildren = grains

  let largeur = hote.clientWidth
  let hauteur = hote.clientHeight
  let figure = 0
  const souris = { x: -999, y: -999, vx: 0, vy: 0, la: 0 }

  /** Donne à chaque grain une place dans la figure, au hasard mais selon la clarté. */
  const viser = () => {
    const e = 0.5
    const image = peindre(largeur * e, hauteur * e, (c) => FIGURES[figure](c, largeur * e, hauteur * e))
    const l = image.width
    const { data } = image.getContext("2d")!.getImageData(0, 0, l, image.height)
    const cumul = new Float32Array(l * image.height)
    let somme = 0
    for (let k = 0; k < cumul.length; k++) {
      const clarte = (data[k * 4] * 0.5 + data[k * 4 + 1] * 0.35 + data[k * 4 + 2] * 0.15) * (data[k * 4 + 3] / 65025)
      somme += clarte ** 1.25
      cumul[k] = somme
    }
    for (let i = 0; i < nombre; i++) {
      const v = Math.random() * somme
      let a = 0
      let b = cumul.length - 1
      while (a < b) {
        const m = (a + b) >> 1
        if (cumul[m] < v) a = m + 1
        else b = m
      }
      tx[i] = ((a % l) + Math.random()) / e
      ty[i] = (Math.floor(a / l) + Math.random()) / e
      grains[i].tint = (data[a * 4] << 16) | (data[a * 4 + 1] << 8) | data[a * 4 + 2]
    }
    nuee.update()
    // Un halo très flou : la même image réduite puis agrandie.
    const petit = peindre(l / 14, image.height / 14, (c) => c.drawImage(image, 0, 0, l / 14, image.height / 14))
    const ancien = halo.texture
    halo.texture = Texture.from(
      peindre(l / 3, image.height / 3, (c) => {
        c.imageSmoothingQuality = "high"
        for (const [x, y] of [[-3, 0], [3, 0], [0, -3], [0, 3], [0, 0], [-6, -4], [6, 4], [6, -4], [-6, 4]]) {
          c.globalAlpha = 0.2
          c.drawImage(petit, x, y, l / 3, image.height / 3)
        }
      }),
    )
    if (ancien !== Texture.EMPTY) ancien.destroy(true)
    halo.width = largeur
    halo.height = hauteur
  }

  const poser = () => {
    for (let i = 0; i < nombre; i++) {
      grains[i].x = px[i]
      grains[i].y = py[i]
    }
  }
  const ranger = () => {
    px.set(tx)
    py.set(ty)
    vx.fill(0)
    vy.fill(0)
    poser()
    halo.alpha = 0.4
    rendu.render(scene)
  }
  const souffler = (x: number, y: number, force: number) => {
    for (let i = 0; i < nombre; i++) {
      const dx = px[i] - x
      const dy = py[i] - y
      const d = Math.hypot(dx, dy) + 1
      const f = (force * (0.4 + Math.random())) / (1 + d * 0.012)
      vx[i] += (dx / d) * f
      vy[i] += (dy / d) * f
    }
  }

  const boucle = creerBoucle((dt, temps) => {
    const rayon = leger ? 62 : 92
    const r2 = rayon * rayon
    const frein = Math.exp(-4.2 * dt)
    let ecart = 0
    souris.vx *= Math.exp(-8 * dt)
    souris.vy *= Math.exp(-8 * dt)
    for (let i = 0; i < nombre; i++) {
      const derive = temps * 0.9 + phase[i]
      let ax = (tx[i] + Math.sin(derive) * 1.3 - px[i]) * raideur[i]
      let ay = (ty[i] + Math.cos(derive * 1.3) * 1.3 - py[i]) * raideur[i]
      if (souris.la) {
        const dx = px[i] - souris.x
        const dy = py[i] - souris.y
        const d2 = dx * dx + dy * dy
        if (d2 < r2) {
          const d = Math.sqrt(d2) + 0.5
          const f = (1 - d / rayon) * 5200
          ax += (dx / d) * f + souris.vx * 5
          ay += (dy / d) * f + souris.vy * 5
        }
      }
      vx[i] = (vx[i] + ax * dt) * frein
      vy[i] = (vy[i] + ay * dt) * frein
      px[i] += vx[i] * dt
      py[i] += vy[i] * dt
      if (i % 40 === 0) ecart += Math.abs(px[i] - tx[i]) + Math.abs(py[i] - ty[i])
    }
    poser()
    const tenue = Math.exp((-ecart / (nombre / 40)) * 0.03)
    halo.alpha += (0.4 * tenue - halo.alpha) * Math.min(1, dt * 6)
    rendu.render(scene)
  })

  const oublier = suivrePointeur(hote, {
    bouger(p) {
      const x = p.x * largeur
      const y = p.y * hauteur
      if (souris.la) {
        souris.vx += (x - souris.x) * 9
        souris.vy += (y - souris.y) * 9
      }
      souris.x = x
      souris.y = y
      souris.la = 1
    },
    quitter: () => (souris.la = 0),
    toucher(p) {
      figure = (figure + 1) % FIGURES.length
      viser()
      if (calme) ranger()
      else souffler(p.x * largeur, p.y * hauteur, 620)
    },
  })

  viser()
  if (calme) ranger()
  else {
    // Au départ, la lumière entre par le bas et monte prendre sa place.
    for (let i = 0; i < nombre; i++) {
      px[i] = largeur * (0.5 + (Math.random() - 0.5) * 1.3)
      py[i] = hauteur * (1.05 + Math.random() * 0.5)
    }
    poser()
    rendu.render(scene)
  }

  return {
    reprendre: () => !calme && boucle.demarrer(),
    suspendre: boucle.arreter,
    redimensionner(l, h) {
      largeur = l
      hauteur = h
      rendu.resize(l, h)
      viser()
      ranger()
    },
    detruire() {
      boucle.arreter()
      oublier()
      // Le moteur d'abord (il perd lui-même son contexte), les textures ensuite : plus rien ne les tient.
      const flou = halo.texture
      scene.destroy({ children: true })
      rendu.destroy({ removeView: true })
      if (flou !== Texture.EMPTY) flou.destroy(true)
      point.destroy(true)
    },
  }
}

const Grains = toile(monter, "Grains. Espace pour changer de figure.")
export default Grains
