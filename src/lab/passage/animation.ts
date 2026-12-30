/**
 * L'animation Lottie, écrite à la main : calques, tracés et images clés du format JSON de Lottie,
 * sans After Effects. Scène de 800 × 640 ; tout ce qui compte tient dans les 520 pixels du centre.
 */
export const DUREE = 300
const L = 800
const H = 640
const SOL = 470
/** Le passage : arche de 170 de large, naissance du cintre à 290. */
const GAUCHE = 315
const DROITE = 485
const CINTRE = 290
const K = 0.5523

type Point = [number, number]
type Trace = { i: Point[]; o: Point[]; v: Point[]; c: boolean }

const trace = (v: Point[], i?: Point[], o?: Point[]): Trace => ({
  v,
  i: i ?? v.map(() => [0, 0]),
  o: o ?? v.map(() => [0, 0]),
  c: true,
})

/** Une arche ; `ferme` (1 → 0) la replie sur sa charnière de gauche, avec la fuite de la perspective. */
function arche(ferme = 1): Trace {
  const l = DROITE - GAUCHE
  const r = l / 2
  const oeil = 400
  const p = ([x, y]: Point): Point => {
    const u = (x - GAUCHE) / l
    const fuite = 1 - 0.26 * u * (1 - ferme)
    return [GAUCHE + (x - GAUCHE) * ferme, oeil + (y - oeil) * fuite]
  }
  const v: Point[] = [[GAUCHE, SOL], [GAUCHE, CINTRE], [GAUCHE + r, CINTRE - r], [DROITE, CINTRE], [DROITE, SOL]]
  const entrees: Point[] = [v[0], v[1], [GAUCHE + r - r * K, CINTRE - r], [DROITE, CINTRE - r * K], v[4]]
  const sorties: Point[] = [v[0], [GAUCHE, CINTRE - r * K], [GAUCHE + r + r * K, CINTRE - r], v[3], v[4]]
  const vers = (poignees: Point[]) =>
    poignees.map((q, k): Point => {
      const a = p(q)
      const b = p(v[k])
      return [a[0] - b[0], a[1] - b[1]]
    })
  return trace(v.map(p), vers(entrees), vers(sorties))
}

const fixe = (k: unknown) => ({ a: 0, k })
/** Images clés [image, valeur], toutes avec un départ et une arrivée adoucis. */
const cles = (liste: [number, unknown][], doux = 0.6) => ({
  a: 1,
  k: liste.map(([t, valeur], n) => ({
    t,
    s: Array.isArray(valeur) ? valeur : [valeur],
    ...(n < liste.length - 1 ? { o: { x: [doux], y: [0] }, i: { x: [1 - doux], y: [1] } } : {}),
  })),
})
const clesTrace = (liste: [number, Trace][]) => cles(liste.map(([t, v]) => [t, [v]]))

const rvb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255)
const plein = (h: string) => ({ ty: "fl", c: fixe([...rvb(h), 1]), o: fixe(100), r: 1 })
/** Liseré : à contre-jour, la lumière fait le tour de la silhouette. */
const lisere = (h: string) => ({ ty: "st", c: fixe([...rvb(h), 1]), o: fixe(100), w: fixe(1.7), lc: 2, lj: 2 })
const degrade = (haut: number, bas: number, teintes: [number, string][]) => ({
  ty: "gf",
  o: fixe(100),
  r: 1,
  t: 1,
  s: fixe([400, haut]),
  e: fixe([400, bas]),
  g: { p: teintes.length, k: fixe(teintes.flatMap(([t, h]) => [t, ...rvb(h)])) },
})
const forme = (ks: unknown) => ({ ty: "sh", ks })
const rectangle = (x: number, y: number, l: number, h: number, r = 0) => ({ ty: "rc", p: fixe([x + l / 2, y + h / 2]), s: fixe([l, h]), r: fixe(r) })
const groupe = (it: unknown[], tr: Record<string, unknown> = {}) => ({
  ty: "gr",
  it: [...it, { ty: "tr", p: fixe([0, 0]), a: fixe([0, 0]), s: fixe([100, 100]), r: fixe(0), o: fixe(100), ...tr }],
})
const calque = (nm: string, shapes: unknown[], ks: Record<string, unknown> = {}) => ({
  ty: 4,
  nm,
  ip: 0,
  op: DUREE + 1,
  st: 0,
  ks: { o: fixe(100), r: fixe(0), p: fixe([0, 0]), a: fixe([0, 0]), s: fixe([100, 100]), ...ks },
  shapes,
})

const OUVRE = 24
const OUVERTE = 78
const FERME = 214
const FERMEE = 262

export function animation(nuit: boolean) {
  const mur = nuit ? "#3a1409" : "#fec791"
  const sol = nuit ? "#1d0a06" : "#f59a5c"
  const encre = nuit ? "#0b0606" : "#141012"
  const contour = "#ff8a45"
  const vantail = nuit ? "#1d1110" : "#2b2223"

  const nappe = (ouvert: number) =>
    trace([[DROITE - 170 * ouvert, SOL], [DROITE, SOL], [DROITE + 190 * ouvert, H], [DROITE - 330 * ouvert - 20, H]])

  // Le marcheur est dessiné à l'échelle 1, les pieds en (0, 0).
  const arriveeJambe = (phase: number): [number, unknown][] =>
    Array.from({ length: 15 }, (_, n) => [70 + n * 11, [100, (n + phase) % 2 ? 100 : 78]] as [number, unknown])
  const jambe = (x: number, phase: number) =>
    groupe([rectangle(-9, 0, 18, 78, 4), lisere(contour), plein(encre)], { p: fixe([x, -78]), s: cles(arriveeJambe(phase), 0.4) })
  const marcheur = [
    groupe([{ ty: "el", p: fixe([0, -177]), s: fixe([38, 40]) }, lisere(contour), plein(encre)]),
    // Un buste en arche, comme la porte.
    groupe([
      forme(
        fixe(
          trace(
            [[-29, -66], [-29, -127], [0, -156], [29, -127], [29, -66]],
            [[0, 0], [0, 0], [-16, 0], [0, -16], [0, 0]],
            [[0, 0], [0, -16], [16, 0], [0, 0], [0, 0]],
          ),
        ),
      ),
      lisere(contour),
      plein(encre),
    ]),
    jambe(-15, 0),
    jambe(15, 1),
  ]
  const trajet = cles([[70, [408, 452, 0]], [130, [420, 480, 0]], [210, [560, 720, 0]]], 0.35)
  const taille = cles([[70, [62, 62, 100]], [130, [88, 88, 100]], [210, [230, 230, 100]]], 0.35)
  const presence = cles([[68, 0], [84, 100], [214, 100], [215, 0]])
  const rebond = groupe(marcheur, {
    p: cles(Array.from({ length: 15 }, (_, n) => [70 + n * 11, [n % 2 ? 2 : -2, n % 2 ? 0 : -5]] as [number, unknown]), 0.4),
  })

  const calques = [
    calque("Marcheur", [rebond], { p: trajet, s: taille, o: presence }),
    calque("Ombre du marcheur", [groupe([forme(fixe(trace([[-24, 0], [24, 0], [62, 170], [-38, 170]]))), plein(nuit ? "#120605" : "#d8703a")])], {
      p: trajet,
      s: taille,
      o: cles([[68, 0], [100, nuit ? 70 : 60], [200, 0]]),
    }),
    calque("Battant", [
      groupe([
        forme(clesTrace([[OUVRE, arche(1)], [(OUVRE + OUVERTE) / 2, arche(0.55)], [OUVERTE, arche(0.14)], [FERME, arche(0.14)], [(FERME + FERMEE) / 2, arche(0.6)], [FERMEE, arche(1)]])),
        plein(vantail),
      ]),
    ]),
    calque("Lumière", [groupe([forme(fixe(arche())), degrade(CINTRE - 85, SOL, [[0, "#ea3b06"], [0.4, "#ff5416"], [0.72, "#fe7d3b"], [1, "#fff0da"]])])]),
    calque("Encadrement", [groupe([rectangle(225, 120, 350, SOL - 120), plein(encre)])]),
    calque("Nappe", [
      groupe([
        forme(clesTrace([[OUVRE, nappe(0.02)], [OUVERTE, nappe(1)], [FERME, nappe(1)], [FERMEE, nappe(0.02)]])),
        degrade(SOL, H, [[0, nuit ? "#ff7a35" : "#fff0da"], [1, sol]]),
      ]),
    ]),
    calque("Sol", [groupe([rectangle(-400, SOL, 1600, 600), plein(sol)])]),
    calque("Mur", [groupe([rectangle(-400, -400, 1600, 1500), plein(mur)])]),
  ]
  return { v: "5.13.0", fr: 60, ip: 0, op: DUREE, w: L, h: H, nm: "Passage", ddd: 0, assets: [], layers: calques.map((c, n) => ({ ind: n + 1, ...c })) }
}
