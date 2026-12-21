import { useRef, type ReactNode } from "react"
import { gsap, prefersReducedMotion } from "../lib/animations"

type MagneticProps = {
  children: ReactNode
  className?: string
  strength?: number
}

export default function Magnetic({ children, className = "", strength = 0.28 }: MagneticProps) {
  const ref = useRef<HTMLDivElement>(null)
  const xTo = useRef<((value: number) => void) | null>(null)
  const yTo = useRef<((value: number) => void) | null>(null)

  const ensureQuickSetters = () => {
    const el = ref.current
    if (!el || xTo.current) return
    xTo.current = gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" })
    yTo.current = gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" })
  }

  const onMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion()) return
    ensureQuickSetters()
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    xTo.current?.((event.clientX - (rect.left + rect.width / 2)) * strength)
    yTo.current?.((event.clientY - (rect.top + rect.height / 2)) * strength)
  }

  const onLeave = () => {
    xTo.current?.(0)
    yTo.current?.(0)
  }

  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} className={`inline-flex ${className}`}>
      {children}
    </div>
  )
}
