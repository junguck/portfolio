import { useEffect, useRef } from "react"
import { prefersReducedMotion } from "../lib/animations"
import SplitHeading from "./SplitHeading"

export default function Quote() {
  const video = useRef<HTMLVideoElement>(null)

  // La vidéo n'est téléchargée et lue que lorsqu'elle est à l'écran.
  useEffect(() => {
    const el = video.current
    if (!el || prefersReducedMotion()) return
    const vue = new IntersectionObserver(([entree]) => {
      if (entree.isIntersecting) el.play().catch(() => {})
      else el.pause()
    })
    vue.observe(el)
    return () => vue.disconnect()
  }, [])

  return (
    <section className="on-deep relative overflow-hidden border-y border-white/10 py-20 sm:py-28">
      
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-6 right-0 hidden font-display text-[190px] leading-none text-white/[0.06] lg:block"
      >
        CRÉATIF
      </span>
            <div className="absolute inset-0 z-0">
          <video ref={video} muted loop playsInline preload="none" aria-hidden="true" className="object-cover w-full h-full opacity-45">
            <source src="/simple/manifeste.mp4" type="video/mp4" />
          </video>
        </div>
      <div className="shell relative">
        <div className="flex items-center justify-between border-b border-white/15 pb-4 font-mono text-[9px] uppercase tracking-[0.22em] text-white/50">
          <span>Manifeste</span>
          <span>Yaoundé — 2026</span>
        </div>

        <SplitHeading
          as="h2"
          text="Je code, je dessine, j'anime — pour que l'idée tienne debout."
          highlight={["l'idée", "debout."]}
          className="mt-8 max-w-5xl font-display text-[clamp(2.4rem,5.4vw,4.8rem)] uppercase leading-[0.92] text-white"
        />

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="h-px w-10 bg-white/40" />
            <p className="signature text-3xl text-white/90">Bryan JUN GUCK</p>
          </div>
          <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-white/40">
            Développeur & créatif numérique
          </p>
        </div>
      </div>

    </section>
  )
}
