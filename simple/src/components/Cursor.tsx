import { useEffect, useRef } from "react"
import { gsap, prefersReducedMotion } from "../lib/animations"

export default function Cursor() {
  const dotRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (prefersReducedMotion()) return
    if (window.matchMedia("(pointer: coarse)").matches) return

    const dot = dotRef.current
    const ring = ringRef.current
    if (!dot || !ring) return

    gsap.set([dot, ring], { xPercent: -50, yPercent: -50, opacity: 0 })

    const dotX = gsap.quickTo(dot, "x", { duration: 0.12, ease: "power2.out" })
    const dotY = gsap.quickTo(dot, "y", { duration: 0.12, ease: "power2.out" })
    const ringX = gsap.quickTo(ring, "x", { duration: 0.45, ease: "power3.out" })
    const ringY = gsap.quickTo(ring, "y", { duration: 0.45, ease: "power3.out" })

    let visible = false
    const onMove = (event: MouseEvent) => {
      dotX(event.clientX)
      dotY(event.clientY)
      ringX(event.clientX)
      ringY(event.clientY)
      if (!visible) {
        visible = true
        gsap.to([dot, ring], { opacity: 1, duration: 0.3 })
      }
    }

    const isInteractive = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return false
      return Boolean(target.closest("a, button, [data-cursor='hover'], input, textarea"))
    }

    const onOver = (event: MouseEvent) => {
      if (isInteractive(event.target)) ring.classList.add("is-active")
    }
    const onOut = (event: MouseEvent) => {
      if (isInteractive(event.target)) ring.classList.remove("is-active")
    }

    window.addEventListener("mousemove", onMove, { passive: true })
    window.addEventListener("mouseover", onOver, { passive: true })
    window.addEventListener("mouseout", onOut, { passive: true })

    return () => {
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseover", onOver)
      window.removeEventListener("mouseout", onOut)
    }
  }, [])

  return (
    <>
      <div ref={dotRef} className="cursor-dot" aria-hidden="true" />
      <div ref={ringRef} className="cursor-ring" aria-hidden="true" />
    </>
  )
}
