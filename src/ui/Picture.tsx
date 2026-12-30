import type { CSSProperties } from "react"
import { media } from "../data/media"

type Props = {
  /** Identifiant dans src/data/media.json */
  id: string
  alt: string
  sizes?: string
  className?: string
  style?: CSSProperties
  eager?: boolean
}

/** Image adaptative (AVIF, repli WebP) avec couleur d'attente et dimensions réservées. */
export default function Picture({ id, alt, sizes = "100vw", className, style, eager }: Props) {
  const fiche = media[id]
  if (!fiche) {
    if (import.meta.env.DEV) console.info(`Image « ${id} » pas encore produite`)
    return <div role="img" aria-label={alt} className={className} style={{ backgroundColor: "#8885", ...style }} />
  }
  const base = `${import.meta.env.BASE_URL}media/${id}`
  return (
    <picture className="contents">
      <source type="image/avif" srcSet={fiche.ws.map((w) => `${base}-${w}.avif ${w}w`).join(", ")} sizes={sizes} />
      <img
        src={`${base}.webp`}
        alt={alt}
        width={fiche.w}
        height={fiche.h}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        decoding="async"
        className={className}
        style={{ backgroundColor: fiche.c, ...style }}
      />
    </picture>
  )
}
