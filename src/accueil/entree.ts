/** L'entrée du site : la scène prévient qu'elle est prête, le chargement ouvre la porte. */
let resoudre: () => void = () => {}
export const scenePrete = new Promise<void>((r) => {
  resoudre = r
})
export const signalerScene = () => resoudre()

const ouvertures = new Set<() => void>()
let ouvert = false

export function ouvrir() {
  if (ouvert) return
  ouvert = true
  ouvertures.forEach((f) => f())
}

export function auMomentDouvrir(f: () => void) {
  if (ouvert) f()
  else ouvertures.add(f)
  return () => void ouvertures.delete(f)
}
