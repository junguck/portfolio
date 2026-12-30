/** Petit moteur isométrique sur canvas 2D : dominos, porte, ombres portées. x et y au sol, z vers le haut. */
type P3 = [number, number, number]
type P2 = [number, number]
export type Etat = { chutes: number[]; ouverture: number; lumiere: number }

const EPAIS = 0.2
const LARGE = 0.66
const GRAND = 1.3
const ECART = 0.6
/** Angle où un domino s'appuie sur le suivant. */
const APPUI = Math.PI / 2 - Math.asin(EPAIS / ECART)
/** Direction des ombres : le soleil vient de derrière, à gauche. */
const OMBRE: P2 = [0.62, 0.3]

/** La porte : demi-largeur, profondeur, hauteur. */
const [B, P, Z] = [1.25, 0.55, 3]

const C30 = Math.cos(Math.PI / 6)
const plan = ([x, y, z]: P3): P2 => [(x - y) * C30, (x + y) * 0.5 - z]

export type Place = { x: number; y: number; cap: number }

/** Les dominos suivent un S qui finit devant la porte ; on le remonte depuis la porte. */
export function tracer(nombre: number): Place[] {
  const places: Place[] = []
  let x = 0
  let y = 1.35
  for (let k = 0; k < nombre; k++) {
    const t = k / (nombre - 1)
    const cap = -Math.PI / 2 - 1.95 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.95)
    if (k) {
      x -= Math.cos(cap) * ECART
      y -= Math.sin(cap) * ECART
    }
    places.unshift({ x, y, cap })
  }
  return places
}

function coins({ x, y, cap }: Place, angle: number): P3[] {
  const c = Math.cos(cap)
  const s = Math.sin(cap)
  const ca = Math.cos(angle)
  const sa = Math.sin(angle)
  const sortie: P3[] = []
  for (const z of [0, GRAND]) {
    for (const [u, v] of [[-EPAIS, -1], [0, -1], [0, 1], [-EPAIS, 1]]) {
      const long = u * ca + z * sa
      const travers = (v * LARGE) / 2
      sortie.push([x + c * long - s * travers, y + s * long + c * travers, -u * sa + z * ca])
    }
  }
  return sortie
}

const FACES = [[4, 5, 6, 7], [1, 2, 6, 5], [3, 0, 4, 7], [0, 1, 5, 4], [2, 3, 7, 6], [3, 2, 1, 0]]
const VUE = [0.612, 0.612, 0.5]

function enveloppe(points: P2[]): P2[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const croix = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const moitie = (liste: P2[]) => {
    const h: P2[] = []
    for (const q of liste) {
      while (h.length > 1 && croix(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop()
      h.push(q)
    }
    h.pop()
    return h
  }
  return [...moitie(p), ...moitie(p.reverse())]
}

/** Tout doit tenir dans la scène, au-dessus de la ligne de temps, quel que soit le format. */
function cadrer(l: number, h: number, places: Place[]) {
  const vus = [...places.flatMap((p) => [plan([p.x, p.y, GRAND]), plan([p.x, p.y + 0.4, 0])]), plan([-B, -P, Z]), plan([B, -P, 0]), plan([B, 0, 0]), plan([-B, 0, 0])]
  const [g, d] = [Math.min(...vus.map((p) => p[0])), Math.max(...vus.map((p) => p[0]))]
  const [t, b] = [Math.min(...vus.map((p) => p[1])), Math.max(...vus.map((p) => p[1]))]
  const u = Math.min((l * 0.86) / (d - g), (h * 0.74) / (b - t))
  return { u, cx: l * 0.47 - (u * (g + d)) / 2, cy: h * 0.43 - (u * (t + b)) / 2 }
}

const melange = (a: number[], b: number[], t: number) =>
  `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * Math.min(1, Math.max(0, t)))).join(" ")})`

const JOUR = { sol: "#ecebe9", ombre: "#cfccc8", haut: [66, 63, 62], clair: [34, 32, 32], sombre: [15, 14, 14] }
const NUIT = { sol: "#0f0d0e", ombre: "#050404", haut: [70, 64, 63], clair: [38, 34, 34], sombre: [22, 20, 20] }
const BRAISE = [255, 96, 30]

export function dessiner(c: CanvasRenderingContext2D, l: number, h: number, places: Place[], etat: Etat, nuit: boolean) {
  const T = nuit ? NUIT : JOUR
  const { u, cx, cy } = cadrer(l, h, places)
  const chemin = (points: P2[]) => {
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.closePath()
  }
  c.save()
  c.fillStyle = T.sol
  c.fillRect(0, 0, l, h)
  c.translate(cx, cy)
  c.scale(u, u)

  // Porte : un bloc noir percé d'une arche, face tournée vers les dominos (+y).
  const R = 0.62
  const naissance = 1.65
  const f = (x: number, z: number, y = 0): P2 => plan([x, y, z])
  const arc = (y: number, de = 0, a = Math.PI, r = R) =>
    Array.from({ length: 25 }, (_, i): P2 => {
      const t = de + ((a - de) * i) / 24
      return f(Math.cos(t) * r, naissance + Math.sin(t) * r, y)
    })

  const { lumiere: feu, ouverture } = etat
  // Nappe de lumière au sol.
  if (feu > 0.001) {
    const loin = 6.4 * feu
    const g = c.createLinearGradient(...f(0, 0), ...f(0, 0, 6.6))
    const force = nuit ? 0.85 : 0.95
    g.addColorStop(0, `rgba(255,128,52,${force * feu})`)
    g.addColorStop(0.35, `rgba(255,96,30,${0.55 * force * feu})`)
    g.addColorStop(1, "rgba(255,81,20,0)")
    c.fillStyle = g
    c.beginPath()
    chemin([f(-R, 0), f(R, 0), f(R + loin * 0.34, 0, loin), f(-R - loin * 0.34, 0, loin)])
    c.fill()
  }

  // Toutes les ombres en un seul tracé : elles se fondent au lieu de s'additionner.
  const auSol = (p: P3[]) => enveloppe(p.map(([x, y, z]) => plan([x + z * OMBRE[0], y + z * OMBRE[1], 0])))
  const angles = etat.chutes.map((v, i) => v * (i === places.length - 1 ? Math.PI / 2 : APPUI))
  const blocs = places.map((place, i) => coins(place, angles[i]))
  const bloc: P3[] = [0, Z].flatMap((z): P3[] => [[-B, 0, z], [B, 0, z], [B, -P, z], [-B, -P, z]])
  c.fillStyle = T.ombre
  c.globalAlpha = 1 - feu * (nuit ? 0.2 : 0.35)
  c.beginPath()
  chemin(auSol(bloc))
  for (const p of blocs) chemin(auSol(p))
  c.fill()
  c.globalAlpha = 1

  // Le bloc de la porte, puis son ouverture.
  c.fillStyle = melange(T.haut, BRAISE, 0)
  c.beginPath()
  chemin([f(-B, Z), f(B, Z), f(B, Z, -P), f(-B, Z, -P)])
  c.fill()
  c.fillStyle = melange(T.sombre, BRAISE, 0)
  c.beginPath()
  chemin([f(B, 0), f(B, Z), f(B, Z, -P), f(B, 0, -P)])
  c.fill()
  c.fillStyle = melange(T.clair, BRAISE, 0)
  c.beginPath()
  chemin([f(-B, 0), f(B, 0), f(B, Z), f(-B, Z)])
  c.fill()

  c.save()
  c.beginPath()
  chemin([f(R, 0), ...arc(0), f(-R, 0)])
  c.clip()
  const g = c.createLinearGradient(...f(0, naissance + R), ...f(0, 0))
  for (const [t, v] of [[0, "#ea3b06"], [0.4, "#ff5416"], [0.75, "#fe7d3b"], [1, "#fff0da"]] as const) g.addColorStop(t, v)
  c.fillStyle = g
  c.fillRect(-4, -5, 8, 9)
  // Le battant pivote vers l'intérieur, charnière à droite : il s'efface derrière le mur.
  const a = ouverture * 1.5
  const v = (x: number, z: number) => plan([R - (R - x) * Math.cos(a), -(R - x) * Math.sin(a), z])
  c.fillStyle = melange(T.sombre, BRAISE, ouverture * 0.25)
  c.beginPath()
  chemin([v(R, 0), ...Array.from({ length: 25 }, (_, i): P2 => v(Math.cos((i / 24) * Math.PI) * R, naissance + Math.sin((i / 24) * Math.PI) * R)), v(-R, 0)])
  c.fill()
  c.restore()

  // Les dominos, du plus loin au plus proche.
  const ordre = places.map((_, i) => i).sort((i, j) => places[i].x + places[i].y - places[j].x - places[j].y)
  for (const i of ordre) {
    const p = blocs[i]
    const chaleur = (feu * 1.15) / (1 + 0.1 * (places[i].x ** 2 * 2.2 + places[i].y ** 2))
    for (const face of FACES) {
      const [a0, b0, c0] = face.map((k) => p[k])
      const e = [b0[0] - a0[0], b0[1] - a0[1], b0[2] - a0[2]]
      const k = [c0[0] - b0[0], c0[1] - b0[1], c0[2] - b0[2]]
      const n = [e[1] * k[2] - e[2] * k[1], e[2] * k[0] - e[0] * k[2], e[0] * k[1] - e[1] * k[0]]
      const long = Math.hypot(n[0], n[1], n[2])
      const [nx, ny, nz] = n.map((q) => q / long)
      if (nx * VUE[0] + ny * VUE[1] + nz * VUE[2] <= 0.001) continue
      const clarte = Math.max(0, nz) * 1 + Math.max(0, ny) * 0.38
      const base = T.sombre.map((q, m) => q + (T.haut[m] - q) * Math.min(1, clarte))
      const versPorte = Math.max(0, -ny) * 0.8 + Math.max(0, nz) * 0.5
      c.fillStyle = melange(base, BRAISE, chaleur * versPorte)
      c.strokeStyle = c.fillStyle
      c.lineWidth = 0.012
      c.beginPath()
      chemin(face.map((q) => plan(p[q])))
      c.fill()
      c.stroke()
    }
  }
  c.restore()
}
