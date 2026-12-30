// Tout ce qui s'imprime : couvertures, jaquette du livre central, gardes, dos et pages. Dessiné à plat, sur canvas.

export const BLEU = "#1D33D1"
export const NUIT = "#121F86"
export const ROSE = "#F2849F"
export const ROSE_PALE = "#F6C6D2"
export const ENCRE = "#13141C"
export const PAPIER = "#F7F5F0"

type Ctx = CanvasRenderingContext2D

const TITRE = "'Anybody Variable', Impact, sans-serif"
const TEXTE = "Georgia, 'Iowan Old Style', 'Noto Serif', 'Times New Roman', serif"
const LARGEURS = [
  "ultra-condensed",
  "extra-condensed",
  "condensed",
  "semi-condensed",
  "normal",
  "semi-expanded",
  "expanded",
  "extra-expanded",
]

export async function chargerPolice() {
  await Promise.all([
    document.fonts.load("900 ultra-condensed 100px 'Anybody Variable'", "Éàùç AZ az"),
    document.fonts.load("700 100px 'Anybody Variable'", "Éàùç AZ az"),
  ])
}

export function toile(l: number, h: number) {
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(l)
  canvas.height = Math.round(h)
  return { canvas, ctx: canvas.getContext("2d", { willReadFrequently: true })! }
}

/** Une ligne de titre toujours aussi large : la police s'ouvre ou se resserre, sa hauteur ne bouge pas. */
function ligne(ctx: Ctx, mots: string, x: number, base: number, largeur: number, corps: number) {
  let choix = LARGEURS[0]
  let mesure = 1
  let ecart = Infinity
  for (const l of LARGEURS) {
    ctx.font = `900 ${l} ${corps}px ${TITRE}`
    const m = ctx.measureText(mots).width
    const e = Math.abs(Math.log(largeur / m))
    if (e < ecart) {
      ecart = e
      choix = l
      mesure = m
    }
  }
  ctx.font = `900 ${choix} ${corps}px ${TITRE}`
  ctx.save()
  ctx.translate(x, base)
  ctx.scale(largeur / mesure, 1)
  ctx.fillText(mots, 0, 0)
  ctx.restore()
}

const disque = (ctx: Ctx, x: number, y: number, r: number, couleur: string) => {
  ctx.fillStyle = couleur
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

const forme = (ctx: Ctx, trace: string, couleur: string) => {
  ctx.fillStyle = couleur
  ctx.fill(new Path2D(trace))
}

const trait = (ctx: Ctx, trace: string, couleur: string, epaisseur: number) => {
  ctx.strokeStyle = couleur
  ctx.lineWidth = epaisseur
  ctx.stroke(new Path2D(trace))
}

type Couverture = {
  lignes: string[]
  auteur: string
  fond: string
  encre: string
  corps: number
  dessin: (ctx: Ctx) => void
}

/** Les couvertures de la librairie, en repère 200 × 300. */
export const COUVERTURES: Couverture[] = [
  {
    lignes: ["Les Fleurs", "du mal"],
    auteur: "Charles Baudelaire",
    fond: "#8A1F6B",
    encre: "#FFFFFF",
    corps: 50,
    dessin(ctx) {
      trait(ctx, "M100 200C100 240 92 268 96 306", "#3E0B30", 9)
      forme(ctx, "M97 272C118 246 150 246 168 256C152 278 122 286 97 272Z", "#3E0B30")
      for (let i = 0; i < 7; i++) {
        ctx.save()
        ctx.translate(100, 190)
        ctx.rotate((i / 7) * Math.PI * 2)
        ctx.fillStyle = ROSE
        ctx.beginPath()
        ctx.ellipse(0, -41, 21, 33, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = "#8A1F6B"
        ctx.beginPath()
        ctx.ellipse(0, -35, 3.2, 15, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
      disque(ctx, 100, 190, 19, "#3E0B30")
      disque(ctx, 100, 190, 7, ROSE_PALE)
    },
  },
  {
    lignes: ["Candide"],
    auteur: "Voltaire",
    fond: "#0B6B4F",
    encre: "#FFFFFF",
    corps: 62,
    dessin(ctx) {
      disque(ctx, 100, 172, 62, ROSE)
      forme(ctx, "M0 214C46 190 150 188 200 208V300H0Z", "#074A36")
      ctx.beginPath()
      ctx.rect(0, 0, 200, 268)
      ctx.clip()
      ctx.lineCap = "round"
      for (let i = -5; i <= 5; i++) trait(ctx, `M${100 + i * 9} ${206 + Math.abs(i) * 1.6}L${100 + i * 46} 316`, "#7ED0A8", 5.5)
      ctx.lineCap = "butt"
    },
  },
  {
    lignes: ["Germinal"],
    auteur: "Émile Zola",
    fond: ENCRE,
    encre: "#FFFFFF",
    corps: 60,
    dessin(ctx) {
      ctx.lineJoin = "round"
      trait(ctx, "M58 262L86 128H114L142 262M80 156L128 196M120 156L72 196M72 196L136 236M128 196L64 236M72 196H128M64 236H136", "#FFFFFF", 5)
      trait(ctx, "M112 122L206 214", "#FFFFFF", 2.6)
      trait(ctx, "M100 124m-25 0a25 25 0 1 0 50 0a25 25 0 1 0 -50 0M100 99V149M75 124H125M82 106L118 142M118 106L82 142", ROSE, 5)
      forme(ctx, "M0 256H200V300H0Z", "#0B6B4F")
      for (const x of [26, 100, 174]) {
        forme(ctx, `M${x} 272C${x} 254 ${x - 9} 244 ${x - 24} 244C${x - 24} 260 ${x - 15} 271 ${x} 272Z`, "#7ED0A8")
        forme(ctx, `M${x} 272C${x} 252 ${x + 9} 240 ${x + 24} 239C${x + 24} 257 ${x + 15} 271 ${x} 272Z`, "#7ED0A8")
        if (x > 80) trait(ctx, `M${x} 268V292`, "#7ED0A8", 3.4)
      }
    },
  },
  {
    lignes: ["Les", "Misérables"],
    auteur: "Victor Hugo",
    fond: "#B3123B",
    encre: "#FFFFFF",
    corps: 50,
    dessin(ctx) {
      ctx.save()
      ctx.translate(92, 262)
      ctx.rotate(0.13)
      ctx.fillStyle = "#FFFFFF"
      ctx.fillRect(-3.5, -146, 7, 170)
      forme(ctx, "M3 -142C26 -154 44 -128 70 -142L60 -116L74 -92C46 -80 28 -104 3 -90Z", ROSE)
      ctx.restore()
      forme(ctx, "M0 300V246L30 224L52 240L82 208L112 236L134 218L162 244L200 214V300Z", "#7D0826")
      forme(ctx, "M0 300V276L40 252L74 280L104 250L146 274L170 258L200 270V300Z", "#520318")
    },
  },
  {
    lignes: ["Bel-Ami"],
    auteur: "Guy de Maupassant",
    fond: "#F3EFE8",
    encre: ENCRE,
    corps: 62,
    dessin(ctx) {
      forme(ctx, "M56 108C70 114 130 114 144 108L138 190H62Z", ENCRE)
      forme(ctx, "M61 166H139L138 190H62Z", "#B3123B")
      forme(ctx, "M24 186C46 198 154 198 176 186C178 204 150 210 100 210C50 210 22 204 24 186Z", ENCRE)
      forme(ctx, "M100 240C88 224 64 226 54 242C48 252 34 252 26 242C28 266 58 278 78 264C88 258 95 254 100 254C105 254 112 258 122 264C142 278 172 266 174 242C166 252 152 252 146 242C136 226 112 224 100 240Z", ROSE)
    },
  },
  {
    lignes: ["Fables"],
    auteur: "Jean de\nLa Fontaine",
    fond: ROSE_PALE,
    encre: ENCRE,
    corps: 64,
    dessin(ctx) {
      forme(ctx, "M-4 172L132 164L156 148L148 172L128 178L-4 186Z", ENCRE)
      forme(ctx, "M26 166C22 122 56 100 86 112C92 94 122 90 130 110L158 118L130 126C130 152 112 168 84 168Z", ENCRE)
      forme(ctx, "M26 166L4 204L50 168Z", ENCRE)
      disque(ctx, 114, 112, 3.6, ROSE_PALE)
      forme(ctx, "M160 110A17 17 0 1 1 150 140Z", "#FFFFFF")
      forme(ctx, "M88 306C88 262 102 236 118 224L112 192L138 210H152L178 192L172 224C190 238 204 264 206 306Z", "#A84300")
      forme(ctx, "M118 224C130 238 138 250 145 266C152 250 160 238 172 224C160 226 152 232 145 240C138 232 130 226 118 224Z", ROSE_PALE)
      disque(ctx, 130, 222, 3.4, ENCRE)
      disque(ctx, 160, 222, 3.4, ENCRE)
      disque(ctx, 145, 262, 5, ENCRE)
    },
  },
  {
    lignes: ["Le Tour", "du monde", "en 80 jours"],
    auteur: "Jules Verne",
    fond: "#A84300",
    encre: "#FFFFFF",
    corps: 40,
    dessin(ctx) {
      disque(ctx, 100, 212, 58, ROSE_PALE)
      trait(ctx, "M42 212H158M100 154V270M52 180H148M52 244H148", "#A84300", 3.6)
      ctx.strokeStyle = "#A84300"
      ctx.lineWidth = 3.6
      ctx.beginPath()
      ctx.ellipse(100, 212, 28, 58, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.save()
      ctx.translate(100, 212)
      ctx.rotate(-0.42)
      ctx.strokeStyle = "#FFFFFF"
      ctx.lineWidth = 5
      ctx.lineCap = "round"
      ctx.setLineDash([0.5, 11])
      ctx.beginPath()
      ctx.ellipse(0, 0, 90, 26, 0, -0.55, Math.PI + 0.55)
      ctx.stroke()
      ctx.restore()
      disque(ctx, 170, 166, 9, "#FFFFFF")
    },
  },
  {
    lignes: ["Le Comte de", "Monte-Cristo"],
    auteur: "Alexandre Dumas",
    fond: NUIT,
    encre: "#FFFFFF",
    corps: 48,
    dessin(ctx) {
      disque(ctx, 132, 164, 40, ROSE)
      forme(ctx, "M-2 216H34V176H44V160H52V176H62V150H84V176H94V188H112V216H202V232H-2Z", ENCRE)
      ctx.fillStyle = "#0B1458"
      ctx.fillRect(0, 226, 200, 74)
      ctx.fillStyle = ROSE
      for (const [x, y, l] of [[98, 237, 68], [114, 248, 42], [104, 259, 56]]) ctx.fillRect(x, y, l, 4.6)
    },
  },
]

function dessinerCouverture(ctx: Ctx, c: Couverture) {
  ctx.fillStyle = c.fond
  ctx.fillRect(0, 0, 200, 300)
  ctx.save()
  c.dessin(ctx)
  ctx.restore()
  ctx.fillStyle = c.encre
  let base = 12 + c.corps * 0.74
  for (const l of c.lignes) {
    ligne(ctx, l, 14, base, 172, c.corps)
    base += c.corps * 0.84
  }
  ctx.font = `700 11.5px ${TITRE}`
  ctx.fillStyle = c.encre
  const nom = c.auteur.split("\n")
  nom.forEach((mot, i) => ctx.fillText(mot, 14, 288 - (nom.length - 1 - i) * 13))
}

/** Pose la couverture `i` dans l'atlas : quatre par rangée. */
export function poserCouverture(ctx: Ctx, i: number, cote: number) {
  ctx.save()
  ctx.translate((i % 4) * cote, Math.floor(i / 4) * cote * 1.5)
  ctx.scale(cote / 200, cote / 200)
  ctx.beginPath()
  ctx.rect(0, 0, 200, 300)
  ctx.clip()
  dessinerCouverture(ctx, COUVERTURES[i])
  ctx.restore()
}

/** Crêtes régulières, creux arrondis : une ligne de vagues d'un bord à l'autre. */
function vague(ctx: Ctx, y: number, decalage: number, couleur: string, x0: number, x1: number, bas: number) {
  const pas = 38.5
  ctx.fillStyle = couleur
  ctx.beginPath()
  ctx.moveTo(x0, bas)
  let x = x0 - pas + (((decalage % pas) + pas) % pas)
  ctx.lineTo(x, y)
  while (x < x1) {
    ctx.quadraticCurveTo(x + pas / 2, y + 19, x + pas, y)
    x += pas
  }
  ctx.lineTo(x1, bas)
  ctx.closePath()
  ctx.fill()
}

/** Le L du logo : un livre debout, un livre couché. Repère 76 × 100. */
export function dessinerL(ctx: Ctx, x: number, y: number, h: number, debout: string, bande: string, couche: string) {
  const k = h / 100
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(k, k)
  ctx.fillStyle = debout
  ctx.beginPath()
  ctx.roundRect(0, 0, 28, 100, 4)
  ctx.fill()
  ctx.fillStyle = couche
  ctx.beginPath()
  ctx.roundRect(31, 72, 45, 28, 4)
  ctx.fill()
  ctx.fillStyle = bande
  ctx.fillRect(0, 14, 28, 5)
  ctx.fillRect(0, 24, 28, 2.5)
  ctx.fillRect(60, 72, 5, 28)
  ctx.restore()
}

/** Découpe de la jaquette, en unités où la hauteur vaut 300 : dos de couverture, dos du livre, plat avant. */
export const JAQUETTE = { largeur: 457.3, plat: 192.5, dos: 41.3 }

/** Vingt mille lieues sous les mers : le titre descend sous l'eau, une ligne par profondeur. */
export function jaquette(hauteur: number) {
  const k = hauteur / 300
  const L = JAQUETTE.largeur
  const { canvas, ctx } = toile(L * k, hauteur)
  ctx.scale(k, k)
  const x0 = L - JAQUETTE.plat
  const gauche = x0 + 12
  const large = JAQUETTE.plat - 25
  ctx.fillStyle = ROSE
  ctx.fillRect(0, 0, L, 300)
  disque(ctx, x0 + 122, 88, 52, "#FFFFFF")

  ctx.fillStyle = ENCRE
  ctx.font = `800 15px ${TITRE}`
  ctx.fillText("Jules Verne", gauche, 27)

  // Quatrième de couverture
  ctx.font = `800 17px ${TITRE}`
  ctx.fillText("Demandez un livre.", 16, 32)
  ctx.fillText("On l'imprime", 16, 53)
  ctx.fillText("ou on le fait venir.", 16, 74)

  const bandes: [number, number, string, string][] = [
    [122, 6, BLEU, "Vingt mille"],
    [172, 25, "#1829AC", "lieues sous"],
    [222, 12, NUIT, "les mers"],
    [270, 30, "#0A0F3C", ""],
  ]
  for (const [y, d, couleur, mots] of bandes) {
    vague(ctx, y, d, couleur, 0, L, 300)
    if (!mots) continue
    ctx.fillStyle = "#FFFFFF"
    ligne(ctx, mots, gauche, y + 46, large, 46)
  }

  // Le Nautilus, tout au fond, et son fanal
  ctx.save()
  ctx.translate(x0 + 66, 289)
  forme(ctx, "M20 -2.4L110 -9V9L20 2.4Z", "rgba(246,198,210,.3)")
  forme(ctx, "M-26 0C-18 -6.4 12 -7 24 0C12 7 -18 6.4 -26 0ZM-24 0L-34 -6.4V6.4Z", ROSE)
  disque(ctx, 6, -0.4, 2.4, "#FFFFFF")
  ctx.restore()

  // Le dos : auteur dans le ciel, titre dans la mer
  ctx.save()
  ctx.translate(L / 2, 0)
  ctx.rotate(Math.PI / 2)
  ctx.textBaseline = "middle"
  ctx.fillStyle = ENCRE
  ctx.font = `800 14px ${TITRE}`
  ctx.fillText("Jules Verne", 14, 0.5)
  ctx.fillStyle = "#FFFFFF"
  ligne(ctx, "Vingt mille lieues sous les mers", 142, 1, 148, 18)
  ctx.restore()
  dessinerL(ctx, 16, 247, 40, "#FFFFFF", "#0A0F3C", ROSE)
  return canvas
}

/** Papier de garde : des vagues en deux roses, avec une lune de temps en temps. */
export function gardes(hauteur: number) {
  const k = hauteur / 300
  const { canvas, ctx } = toile(200 * k, hauteur)
  ctx.scale(k, k)
  ctx.fillStyle = ROSE
  ctx.fillRect(0, 0, 200, 300)
  const r = 20
  for (let j = 0; j < 34; j++) {
    for (let i = -1; i < 6; i++) {
      const x = i * r * 2 + (j % 2 ? r : 0)
      const y = j * (r / 2) - 4
      const lune = (i * 7 + j * 5) % 23 === 0
      disque(ctx, x, y, r, ROSE_PALE)
      disque(ctx, x, y, r * 0.8, ROSE)
      disque(ctx, x, y, r * 0.56, ROSE_PALE)
      disque(ctx, x, y, r * 0.34, lune ? "#FFFFFF" : BLEU)
    }
  }
  return canvas
}

const DOS: [string, string][] = [
  ["Les Fleurs du mal", "Baudelaire"],
  ["Candide", "Voltaire"],
  ["Germinal", "Émile Zola"],
  ["Les Misérables", "Victor Hugo"],
  ["Bel-Ami", "Maupassant"],
  ["Fables", "La Fontaine"],
  ["Le Tour du monde en 80 jours", "Jules Verne"],
  ["Le Comte de Monte-Cristo", "Alexandre Dumas"],
  ["Manon Lescaut", "abbé Prévost"],
  ["Le Grand Meaulnes", "Alain-Fournier"],
  ["La Dame aux camélias", "Alexandre Dumas fils"],
  ["David Copperfield", "Charles Dickens"],
  ["Notre-Dame de Paris", "Victor Hugo"],
  ["Le Rouge et le Noir", "Stendhal"],
  ["Madame Bovary", "Gustave Flaubert"],
  ["Le Père Goriot", "Balzac"],
]

/** Seize dos, un par ligne, en blanc sur noir : le blanc reçoit l'encre du livre. */
export function dosImprimes(largeur: number) {
  const h = largeur / 8
  const { canvas, ctx } = toile(largeur, h * 16)
  ctx.fillStyle = "#000"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = "#FFF"
  ctx.textBaseline = "middle"
  DOS.forEach(([titre, auteur], i) => {
    const y = (i + 0.5) * h
    const style = i % 4
    const marge = largeur * 0.075
    const filet = (x: number, l: number) => ctx.fillRect(x, i * h, l, h)
    if (style === 0) {
      filet(largeur * 0.03, largeur * 0.012)
      filet(largeur * 0.958, largeur * 0.012)
    } else if (style === 1) {
      filet(largeur * 0.03, largeur * 0.022)
    } else if (style === 2) {
      disque(ctx, largeur * 0.945, y, h * 0.2, "#FFF")
    }
    ctx.textAlign = "right"
    ctx.font = `600 condensed ${h * 0.33}px ${TITRE}`
    const droite = largeur * (style === 2 ? 0.9 : 0.93)
    ctx.fillText(auteur, droite, y + h * 0.02)
    const place = droite - ctx.measureText(auteur).width - marge - h * 0.36
    ctx.textAlign = "left"
    let corps = h * 0.68
    ctx.font = `900 condensed ${corps}px ${TITRE}`
    corps *= Math.min(1, place / ctx.measureText(titre).width)
    ctx.font = `900 condensed ${corps}px ${TITRE}`
    ctx.fillText(titre, marge, y + h * 0.03)
  })
  return canvas
}

const RECIT = [
  "L'année 1866 fut marquée par un événement bizarre, un phénomène inexpliqué et inexplicable que personne n'a sans doute oublié. Sans parler des rumeurs qui agitaient les populations des ports et surexcitaient l'esprit public à l'intérieur des continents, les gens de mer furent particulièrement émus. Les négociants, armateurs, capitaines de navires, skippers et masters de l'Europe et de l'Amérique, officiers des marines militaires de tous pays, et, après eux, les gouvernements des divers États des deux continents, se préoccupèrent de ce fait au plus haut point.",
  "En effet, depuis quelque temps, plusieurs navires s'étaient rencontrés sur mer avec « une chose énorme », un objet long, fusiforme, parfois phosphorescent, infiniment plus vaste et plus rapide qu'une baleine.",
  "Les faits relatifs à cette apparition, consignés aux divers livres de bord, s'accordaient assez exactement sur la structure de l'objet ou de l'être en question, la vitesse inouïe de ses mouvements, la puissance surprenante de sa locomotion, la vie particulière dont il semblait doué. Si c'était un cétacé, il surpassait en volume tous ceux que la science avait classés jusqu'alors.",
  "Or, il existait, le fait en lui-même n'était plus niable, et, avec ce penchant qui pousse au merveilleux la cervelle humaine, on comprendra l'émotion produite dans le monde entier par cette surnaturelle apparition. Quant à la rejeter au rang des fables, il fallait y renoncer.",
]

/** Texte justifié. `retrait(ligne)` réserve la place d'une lettrine. Rend l'ordonnée de la dernière ligne. */
function justifier(
  ctx: Ctx,
  paragraphes: string[],
  x: number,
  y: number,
  largeur: number,
  interligne: number,
  bas: number,
  retrait: (ligne: number) => number,
) {
  const espace = ctx.measureText(" ").width
  let n = 0
  for (const p of paragraphes) {
    let alinea = n === 0 ? 0 : 44
    let mots: string[] = []
    let somme = 0
    const poser = (fin: boolean) => {
      const r = retrait(n) + alinea
      const libre = largeur - r - somme
      const e = fin || mots.length < 2 ? espace : libre / (mots.length - 1)
      let cx = x + r
      for (const m of mots) {
        ctx.fillText(m, cx, y)
        cx += ctx.measureText(m).width + e
      }
      y += interligne
      n++
      mots = []
      somme = 0
      alinea = 0
    }
    for (const mot of p.split(" ")) {
      const l = ctx.measureText(mot).width
      if (somme + l + espace * mots.length > largeur - retrait(n) - alinea) {
        poser(false)
        if (y > bas) return y
      }
      mots.push(mot)
      somme += l
    }
    poser(true)
    if (y > bas) return y
  }
  return y
}

const rien = () => 0

const PAGES: ((ctx: Ctx) => void)[] = [
  // Page de titre
  (ctx) => {
    ctx.fillStyle = ENCRE
    ctx.font = `800 54px ${TITRE}`
    ctx.fillText("Jules Verne", 120, 190)
    ligne(ctx, "Vingt mille", 120, 450, 760, 236)
    ligne(ctx, "lieues sous", 120, 646, 760, 236)
    ligne(ctx, "les mers", 120, 842, 760, 236)
    disque(ctx, 690, 1080, 96, ROSE)
    ctx.save()
    ctx.beginPath()
    ctx.rect(120, 0, 760, 1500)
    ctx.clip()
    ctx.translate(120, 1086)
    ctx.scale(3.95, 3.95)
    vague(ctx, 0, 0, BLEU, 0, 192.5, 40)
    ctx.restore()
    dessinerL(ctx, 120, 1290, 100, BLEU, "#FFFFFF", ROSE)
  },
  // Ouverture de chapitre
  (ctx) => {
    ctx.fillStyle = ROSE
    ligne(ctx, "I", 120, 330, 62, 300)
    ctx.fillStyle = ENCRE
    ligne(ctx, "Un écueil fuyant", 230, 330, 650, 178)
    ctx.font = `900 ultra-condensed 214px ${TITRE}`
    ctx.fillText("L", 118, 606)
    ctx.font = `33px ${TEXTE}`
    justifier(ctx, [RECIT[0].slice(2), RECIT[1], RECIT[2]], 120, 484, 760, 50, 1330, (l) => (l < 3 ? 104 : 0))
    ctx.font = `30px ${TEXTE}`
    ctx.fillText("7", 490, 1424)
  },
  // Page courante
  (ctx) => {
    ctx.fillStyle = ENCRE
    ctx.font = `italic 30px ${TEXTE}`
    ctx.fillText("Vingt mille lieues sous les mers", 280, 148)
    ctx.font = `33px ${TEXTE}`
    justifier(ctx, [RECIT[2], RECIT[3], RECIT[1], RECIT[0]], 120, 236, 760, 50, 1330, rien)
    ctx.font = `30px ${TEXTE}`
    ctx.fillText("12", 482, 1424)
  },
  // Planche : le hublot
  (ctx) => {
    ctx.fillStyle = BLEU
    ctx.fillRect(100, 120, 800, 1120)
    disque(ctx, 500, 640, 322, NUIT)
    disque(ctx, 500, 640, 270, ROSE_PALE)
    ctx.save()
    ctx.beginPath()
    ctx.arc(500, 640, 270, 0, Math.PI * 2)
    ctx.clip()
    disque(ctx, 610, 530, 84, "#FFFFFF")
    ctx.translate(220, 640)
    ctx.scale(4.2, 4.2)
    vague(ctx, 0, 10, BLEU, 0, 140, 90)
    vague(ctx, 26, 28, NUIT, 0, 140, 90)
    forme(ctx, "M36 20C46 11 82 10 98 20C82 30 46 29 36 20ZM39 20L25 11V29Z", ROSE)
    disque(ctx, 78, 19, 3.4, "#FFFFFF")
    ctx.restore()
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      disque(ctx, 500 + Math.cos(a) * 296, 640 + Math.sin(a) * 296, 9, ROSE)
    }
    ctx.fillStyle = ENCRE
    ctx.font = `italic 34px ${TEXTE}`
    ctx.textAlign = "center"
    ctx.fillText("« Une chose énorme »", 500, 1332)
    ctx.textAlign = "left"
  },
]

export const NB_PAGES = PAGES.length

/** Une page, prête à être posée dans la texture des feuilles (deux par rangée). */
export function dessinerPage(ctx: Ctx, i: number, largeur: number) {
  ctx.save()
  ctx.translate((i % 2) * largeur, Math.floor(i / 2) * largeur * 1.5)
  ctx.scale(largeur / 1000, largeur / 1000)
  ctx.beginPath()
  ctx.rect(0, 0, 1000, 1500)
  ctx.clip()
  PAGES[i](ctx)
  ctx.restore()
}
