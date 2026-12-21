import { useEffect, useRef, useState } from "react"
import { gsap, prefersReducedMotion } from "../lib/animations"

export default function Preloader({ onDone }: { onDone: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [count, setCount] = useState(0)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    if (prefersReducedMotion()) {
      onDone()
      return
    }

    const counter = { value: 0 }
    const tl = gsap.timeline({
      onComplete: () => onDone(),
    })

    // Filet de sécurité : l'overlay ne doit jamais bloquer le site
    const safety = window.setTimeout(() => onDone(), 4500)

    tl.to(counter, {
      value: 100,
      duration: 1.25,
      ease: "power2.inOut",
      onUpdate: () => setCount(Math.round(counter.value)),
    })
      .fromTo(
        ".loader-name span",
        { yPercent: 110, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.8, ease: "power4.out", stagger: 0.08 },
        0.15,
      )
      .fromTo(".loader-line", { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: "power2.inOut" }, 0.1)
      .to(".loader-content", { yPercent: -40, opacity: 0, duration: 0.5, ease: "power2.in" }, "+=0.1")
      .to(root, { yPercent: -100, duration: 0.85, ease: "expo.inOut" }, "-=0.25")

    return () => {
      window.clearTimeout(safety)
      tl.kill()
    }
  }, [onDone])

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[90] flex flex-col justify-between bg-[#08090b] px-6 py-8 sm:px-12 sm:py-10"
      aria-hidden="true"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent/40 bg-accent/10 text-[11px] font-semibold tracking-tight text-accent">
          BJ
        </span>
        <span className="text-[11px] uppercase tracking-[0.28em] text-white/40">
          Portfolio — 2026
        </span>
      </div>

      <div className="loader-content flex flex-col items-start">
        <div className="loader-name overflow-hidden font-display text-[13vw] font-semibold leading-[0.92] tracking-[-0.04em] sm:text-[8vw]">
          <span className="block">Bryan</span>
          <span className="block text-white/30">JUN GUCK</span>
        </div>
        <div className="mt-8 flex w-full max-w-md items-center gap-4">
          <div className="h-px flex-1 overflow-hidden bg-white/10">
            <div className="loader-line h-px w-full origin-left bg-accent" />
          </div>
          <span className="font-display text-sm tabular-nums text-accent">
            {String(count).padStart(3, "0")}%
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.24em] text-white/30">
        <span>Chargement de l'expérience</span>
        <span>Yaoundé, CM</span>
      </div>
    </div>
  )
}
