import { useEffect, useRef } from "react"
import { gsap, ScrollTrigger, prefersReducedMotion } from "../lib/animations"
import { marqueeItems } from "../data"

export default function Marquee() {
  const trackRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const track = trackRef.current
    if (!track || prefersReducedMotion()) return

    const tween = gsap.to(track, {
      xPercent: -50,
      duration: 26,
      ease: "none",
      repeat: -1,
    })

    let resetTimer = 0
    const trigger = ScrollTrigger.create({
      onUpdate: (self) => {
        const velocity = Math.abs(self.getVelocity())
        const speed = gsap.utils.clamp(1, 6.5, 1 + velocity / 600)
        gsap.to(tween, { timeScale: speed, duration: 0.35, overwrite: true })

        window.clearTimeout(resetTimer)
        resetTimer = window.setTimeout(() => {
          gsap.to(tween, { timeScale: 1, duration: 1.2, overwrite: true })
        }, 160)
      },
    })

    return () => {
      window.clearTimeout(resetTimer)
      trigger.kill()
      tween.kill()
    }
  }, [])

  return (
    <div className="relative overflow-hidden border-y border-white/10 bg-[#0e1f2d] py-4">
      <div ref={trackRef} className="flex w-max items-center whitespace-nowrap">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex items-center" aria-hidden={copy === 1}>
            {marqueeItems.map((item) => (
              <span key={item} className="flex items-center">
                <span className="px-6 font-display text-[13px] font-semibold uppercase tracking-[0.26em] text-white/90">
                  {item}
                </span>
                <span className="text-[10px] text-white/60">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
