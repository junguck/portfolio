import { useEffect } from "react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import Lenis from "lenis"

gsap.registerPlugin(ScrollTrigger)

export { gsap, ScrollTrigger }

let lenis: Lenis | null = null

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

export function scrollToSection(target: string, offset = -72) {
  if (!target) return
  if (lenis) {
    lenis.scrollTo(target, { offset, duration: 1.35 })
    return
  }
  const el = document.querySelector(target)
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" })
}

/** Smooth scroll (Lenis) synchronisé avec le ticker GSAP + ScrollTrigger. */
export function useSmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return

    const instance = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.6,
      wheelMultiplier: 1,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    })
    lenis = instance

    const onScroll = () => ScrollTrigger.update()
    instance.on("scroll", onScroll)

    const tick = (time: number) => instance.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    ScrollTrigger.refresh()

    return () => {
      instance.off("scroll", onScroll)
      gsap.ticker.remove(tick)
      instance.destroy()
      lenis = null
    }
  }, [])
}

/** Révélations + parallaxe globales, une fois le préchargeur terminé. */
export function useGlobalScrollEffects(ready: boolean) {
  useEffect(() => {
    if (!ready) return
    const reduce = prefersReducedMotion()

    const ctx = gsap.context(() => {
      if (reduce) {
        gsap.set("[data-reveal]", { opacity: 1, y: 0 })
      } else {
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
          const delay = Number(el.dataset.revealDelay ?? 0)
          gsap.fromTo(
            el,
            { y: 44, opacity: 0, filter: "blur(12px)", scale: 0.985 },
            {
              y: 0,
              opacity: 1,
              filter: "blur(0px)",
              scale: 1,
              duration: 1.15,
              delay,
              ease: "expo.out",
              clearProps: "filter,scale",
              scrollTrigger: { trigger: el, start: "top 90%", once: true },
            },
          )
        })

        gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
          const depth = Number(el.dataset.parallax ?? 0.12)
          gsap.fromTo(
            el,
            { yPercent: depth * 40 },
            {
              yPercent: -depth * 100,
              ease: "none",
              scrollTrigger: {
                trigger: el.closest<HTMLElement>("section") ?? el,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.6,
              },
            },
          )
        })
      }
    }, document.body)

    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener("load", refresh)
    const timer = window.setTimeout(refresh, 350)

    return () => {
      window.removeEventListener("load", refresh)
      window.clearTimeout(timer)
      ctx.revert()
    }
  }, [ready])
}
