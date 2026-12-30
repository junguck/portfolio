import type { CSSProperties, ReactNode } from "react"

type Props = { niveau?: 1 | 2; lignes: ReactNode[]; className?: string; id?: string }

/** Un slogan d'affiche : chaque ligne sort de derrière une arête. */
export default function Slogan({ niveau = 2, lignes, className = "", id }: Props) {
  const Titre = niveau === 1 ? "h1" : "h2"
  return (
    <Titre id={id} className={`slogan ${className}`}>
      {lignes.map((ligne, i) => (
        <span key={i} className="slogan-ligne" style={{ "--rang": i } as CSSProperties}>
          <span>{ligne}</span>{" "}
        </span>
      ))}
    </Titre>
  )
}
