import Lenis from "lenis"

let lenis: Lenis | null = null

/** Défilement adouci, mêmes réglages que le portfolio. Appeler `avancer` à chaque image. */
export function demarrerDefilement() {
  lenis = new Lenis({
    duration: 1.05,
    smoothWheel: true,
    touchMultiplier: 1.6,
    wheelMultiplier: 1,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  })
  return () => {
    lenis?.destroy()
    lenis = null
  }
}

export const avancer = (ms: number) => lenis?.raf(ms)
export const suspendre = (oui: boolean) => (oui ? lenis?.stop() : lenis?.start())

/** Amène la page à une position (en pixels). */
export function allerA(y: number, duree = 1.6) {
  if (lenis) lenis.scrollTo(y, { duration: duree, force: true, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) })
  else window.scrollTo({ top: y })
}
