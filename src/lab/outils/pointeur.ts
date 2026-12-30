export type Point = {
  /** Position dans la scène, de 0 à 1. */
  x: number
  y: number
  presse: boolean
  tactile: boolean
}

type Gestes = {
  bouger?(point: Point): void
  appuyer?(point: Point): void
  relacher?(point: Point): void
  /** Un toucher bref, sans déplacement (ou la barre d'espace). */
  toucher?(point: Point): void
  quitter?(): void
}

const FLECHES: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

/**
 * Souris, doigt et clavier derrière une seule interface.
 * Le défilement vertical de la page reste au navigateur (`touch-action: pan-y` sur l'hôte) :
 * s'il prend la main, on reçoit « pointercancel » et le geste s'arrête proprement.
 */
export function suivrePointeur(hote: HTMLElement, gestes: Gestes) {
  const point: Point = { x: 0.5, y: 0.5, presse: false, tactile: false }
  let departX = 0
  let departY = 0
  let departT = 0

  const placer = (e: PointerEvent) => {
    const r = hote.getBoundingClientRect()
    point.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
    point.y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
    point.tactile = e.pointerType !== "mouse"
  }
  const surBouge = (e: PointerEvent) => {
    placer(e)
    gestes.bouger?.(point)
  }
  const surAppui = (e: PointerEvent) => {
    if (e.button !== 0) return
    placer(e)
    departX = e.clientX
    departY = e.clientY
    departT = e.timeStamp
    point.presse = true
    gestes.appuyer?.(point)
  }
  const surRelache = (e: PointerEvent) => {
    if (!point.presse) return
    placer(e)
    point.presse = false
    gestes.relacher?.(point)
    const bref = e.timeStamp - departT < 450 && Math.hypot(e.clientX - departX, e.clientY - departY) < 10
    if (bref) gestes.toucher?.(point)
    if (point.tactile) gestes.quitter?.()
  }
  const surSortie = () => {
    if (point.presse) {
      point.presse = false
      gestes.relacher?.(point)
    }
    gestes.quitter?.()
  }
  const surTouche = (e: KeyboardEvent) => {
    if (e.target !== hote) return
    const fleche = FLECHES[e.key]
    if (fleche) {
      e.preventDefault()
      point.x = Math.min(1, Math.max(0, point.x + fleche[0] * 0.05))
      point.y = Math.min(1, Math.max(0, point.y + fleche[1] * 0.05))
      point.tactile = false
      gestes.bouger?.(point)
    } else if ((e.key === " " || e.key === "Enter") && !e.repeat) {
      e.preventDefault()
      gestes.toucher?.(point)
    }
  }

  hote.addEventListener("pointermove", surBouge)
  hote.addEventListener("pointerdown", surAppui)
  hote.addEventListener("pointerup", surRelache)
  hote.addEventListener("pointercancel", surSortie)
  hote.addEventListener("pointerleave", surSortie)
  hote.addEventListener("keydown", surTouche)
  return () => {
    hote.removeEventListener("pointermove", surBouge)
    hote.removeEventListener("pointerdown", surAppui)
    hote.removeEventListener("pointerup", surRelache)
    hote.removeEventListener("pointercancel", surSortie)
    hote.removeEventListener("pointerleave", surSortie)
    hote.removeEventListener("keydown", surTouche)
  }
}
