import { useEffect, useRef, useState, type ReactNode } from "react"

/** Titre qui s'ouvre comme une porte quand il entre à l'écran : ses lettres passent d'étroites à larges. */
export default function Titre({ children, className = "titre-l", ouverture = 88, id }: { children: ReactNode; className?: string; ouverture?: number; id?: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  const [ouvert, setOuvert] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    const vue = new IntersectionObserver(([e]) => setOuvert(e.isIntersecting), { rootMargin: "0px 0px -12% 0px" })
    vue.observe(ref.current)
    return () => vue.disconnect()
  }, [])
  return (
    <h2
      ref={ref}
      id={id}
      className={`titre titre-porte ${className}`}
      style={{ "--ouverture": ouvert ? ouverture : 50 } as React.CSSProperties}
    >
      {children}
    </h2>
  )
}
