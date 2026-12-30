import manifeste from "./media.json"

export type Media = { w: number; h: number; ws: number[]; c: string }

/** Images de public/media : dimensions, largeurs disponibles et couleur d'attente. */
export const media = manifeste as Record<string, Media | undefined>

/** Adresse d'une image, à la largeur disponible la plus proche. */
export function mediaUrl(id: string, largeur = 960) {
  const fiche = media[id]
  if (!fiche) return ""
  const choix = fiche.ws.find((w) => w >= largeur) ?? fiche.ws[fiche.ws.length - 1]
  return `${import.meta.env.BASE_URL}media/${id}-${choix}.avif`
}
