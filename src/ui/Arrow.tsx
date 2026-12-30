/** Flèche qui « passe la porte » : droite pour avancer, diagonale pour sortir du site. */
export default function Arrow({ out = false, className = "h-[0.85em] w-[0.85em]" }: { out?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className={className} aria-hidden="true">
      {out ? <path d="M5 19 19 5M7 5h12v12" /> : <path d="M2 12h19M13 4l8 8-8 8" />}
    </svg>
  )
}
