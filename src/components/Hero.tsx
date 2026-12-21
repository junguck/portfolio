import { useEffect, useLayoutEffect, useRef } from "react"
import LiquidScene from "./LiquidScene"
import { gsap, prefersReducedMotion, scrollToSection } from "../lib/animations"
import { heroStats, profile } from "../data"

export default function Hero({ ready }: { ready: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const portraitRef = useRef<HTMLDivElement>(null)
  const tiltRef = useRef<HTMLDivElement>(null)
  const cursorLabelRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!ready) return
    const root = rootRef.current
    if (!root) return

    if (prefersReducedMotion()) {
      gsap.set(root.querySelectorAll("[data-hero]"), { opacity: 1, y: 0 })
      gsap.set(portraitRef.current, { opacity: 1 })
      return
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "expo.out" } })
      tl.fromTo(
        root.querySelectorAll("[data-hero]"),
        { y: 48, opacity: 0, filter: "blur(14px)" },
        { y: 0, opacity: 1, filter: "blur(0px)", duration: 1.25, stagger: 0.09, clearProps: "filter" },
        0.1,
      )
        .fromTo(
          root.querySelectorAll("[data-hero-word]"),
          { yPercent: 112, rotate: 4 },
          { yPercent: 0, rotate: 0, duration: 1.35, stagger: 0.1 },
          0.15,
        )
        .fromTo(
          portraitRef.current,
          { yPercent: 14, opacity: 0, clipPath: "inset(14% 6% 0% 6%)" },
          { yPercent: 0, opacity: 1, clipPath: "inset(0% 0% 0% 0%)", duration: 1.7, clearProps: "clipPath" },
          0.3,
        )
        .fromTo(
          root.querySelectorAll("[data-hero-stat]"),
          { y: 36, opacity: 0, filter: "blur(8px)" },
          { y: 0, opacity: 1, filter: "blur(0px)", duration: 1, stagger: 0.09, clearProps: "filter" },
          0.7,
        )
    }, root)

    return () => ctx.revert()
  }, [ready])

  useEffect(() => {
    const el = portraitRef.current
    const tilt = tiltRef.current
    const label = cursorLabelRef.current
    if (!el || !tilt || prefersReducedMotion() || window.matchMedia("(pointer: coarse)").matches) return

    const xTo = gsap.quickTo(el, "x", { duration: 0.9, ease: "power3.out" })
    const yTo = gsap.quickTo(el, "y", { duration: 0.9, ease: "power3.out" })
    const rotateXTo = gsap.quickTo(tilt, "rotationX", { duration: 0.6, ease: "power2.out" })
    const rotateYTo = gsap.quickTo(tilt, "rotationY", { duration: 0.6, ease: "power2.out" })
    const labelXTo = label ? gsap.quickTo(label, "x", { duration: 0.35, ease: "power2.out" }) : null
    const labelYTo = label ? gsap.quickTo(label, "y", { duration: 0.35, ease: "power2.out" }) : null
    if (label) gsap.set(label, { xPercent: -50, yPercent: -50 })

    const onMove = (event: MouseEvent) => {
      const nx = event.clientX / window.innerWidth - 0.5
      const ny = event.clientY / window.innerHeight - 0.5
      xTo(nx * 16)
      yTo(ny * 10)
      rotateYTo(nx * 9)
      rotateXTo(-ny * 7)
      if (label && labelXTo && labelYTo) {
        const rect = el.getBoundingClientRect()
        labelXTo(event.clientX - rect.left)
        labelYTo(event.clientY - rect.top)
      }
    }
    window.addEventListener("mousemove", onMove)
    return () => window.removeEventListener("mousemove", onMove)
  }, [])

  return (
    <section id="accueil" ref={rootRef} className="relative overflow-hidden border-b border-line/12">
      <LiquidScene className="absolute inset-0 z-0 h-full w-full" />
      <div className="pointer-events-none absolute inset-0 z-[1] bg-bg/20" aria-hidden="true" />

      <div className="shell relative z-10 pt-28 sm:pt-32 lg:pt-36">
        <div className="flex items-center justify-between border-b border-line/12 pb-4 font-mono text-[10px] uppercase tracking-[0.22em] text-muted">
          <span>Portfolio — 2026</span>
          <span className="hidden sm:block">Yaoundé, Cameroun</span>
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            {profile.availability}
          </span>
        </div>

        <div className="grid items-end gap-8 pb-6 pt-10 sm:pt-14 lg:grid-cols-[1.06fr_0.94fr] lg:gap-4">
          <div className="relative z-10">
            <h1 data-hero className="display-xl opacity-0">
              <span className="block overflow-hidden pb-[0.06em]">
                <span data-hero-word className="block will-change-transform">Salut</span>
              </span>
              <span className="block overflow-hidden pb-[0.06em]">
                <span data-hero-word className="block will-change-transform">je suis</span>
              </span>
              <span className="block overflow-hidden pb-[0.06em]">
                <span data-hero-word className="block will-change-transform text-accent">Bryan</span>
              </span>
            </h1>

            <div className="mt-8 flex max-w-xl flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <p data-hero className="text-[15px] leading-relaxed text-muted opacity-0 text-gray-200">
                Élève ingénieur en IA à l'ENSPY, je construis des sites, des interfaces et
                des expériences 3D qui sortent de l'ordinaire. Code propre, design franc,
                mouvement au bon endroit.
              </p>
              <div data-hero className="shrink-0 opacity-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                  Basé à
                </p>
                <p className="mt-1 text-sm">{profile.location}</p>
              </div>
            </div>

            <div data-hero className="mt-9 flex flex-wrap items-center gap-3 opacity-0">
              <a
                href="#contact"
                onClick={(event) => {
                  event.preventDefault()
                  scrollToSection("#contact")
                }}
                className="btn-solid"
              >
                Travaillons ensemble
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M7 17 17 7M9 7h8v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
              <a
                href="#projets"
                onClick={(event) => {
                  event.preventDefault()
                  scrollToSection("#projets")
                }}
                className="btn-line"
              >
                Voir les projets
              </a>
              <div className="ml-1 flex items-center gap-2">
                <a
                  href={profile.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-deep text-white transition-transform hover:-translate-y-0.5"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm6 0h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C20.3 8.65 21 11.1 21 14.3V21h-4v-5.9c0-1.4-.03-3.2-1.95-3.2-1.95 0-2.25 1.52-2.25 3.1V21H9V9Z" />
                  </svg>
                </a>
                <a
                  href={`mailto:${profile.email}`}
                  aria-label="E-mail"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-line/25 text-fg transition-colors hover:border-fg"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M3 7.5 12 13l9-5.5M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              </div>
            </div>
          </div>

          <div className="relative h-[400px] sm:h-[500px] lg:h-[600px]">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -left-10 top-6 font-display text-[150px] leading-none text-outline lg:block"
            >
              DEV
            </span>
            <svg
              className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 sm:h-[500px] sm:w-[500px]"
              viewBox="0 0 400 400"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="200" cy="200" r="150" stroke="rgb(var(--line))" strokeOpacity="0.22" strokeDasharray="2 10" />
              <circle cx="200" cy="200" r="186" stroke="rgb(var(--accent))" strokeOpacity="0.28" strokeDasharray="1 14" />
            </svg>

            <div
              ref={portraitRef}
              className="group/portrait absolute inset-x-0 bottom-0 mx-auto w-[88%] max-w-[380px] opacity-0"
            >
              <div
                ref={cursorLabelRef}
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 z-30 hidden items-center gap-2 rounded-full border border-line/30 bg-bg/90 px-3 py-1.5 font-mono text-[8px] uppercase tracking-[0.18em] text-fg opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover/portrait:opacity-100 lg:flex"
              >
                <span className="h-1 w-1 rounded-full bg-accent" />
                JUN
              </div>

              <div className="[perspective:900px]">
                <div
                  ref={tiltRef}
                  className="tilt [transform-style:preserve-3d]"
                  style={{ transition: "none" }}
                >
                  <div className="portrait-frame overflow-hidden">
                    <img
                      src="/portrait.jpg"
                      // alt="Portrait de Bryan JUN GUCK"
                      width={900}
                      height={992}
                      className="h-[350px] w-full scale-[1.02] object-cover object-top transition-transform duration-700 group-hover/portrait:scale-105 sm:h-[450px] lg:h-[520px]"
                      // draggable={false}
                    />
                  </div>
                </div>
              </div>
              {/* <div className="floaty absolute -left-3 bottom-16 bg-accent-deep px-3 py-2 font-mono text-[9px] uppercase tracking-[0.18em] text-white sm:-left-6">
                React · Three.js
              </div>
              <div className="floaty-delay absolute -right-2 top-12 border border-line/25 bg-bg px-3 py-2 font-mono text-[9px] uppercase tracking-[0.18em]">
                ENSPY · Art numérique
              </div> */}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 border-t border-line/12">
          {heroStats.map((stat) => (
            <div
              key={stat.label}
              data-hero-stat
              className="flex flex-col gap-1 border-r border-line/12 py-6 pr-4 last:border-r-0 sm:flex-row sm:items-end sm:justify-between sm:gap-4 sm:pl-5 sm:first:pl-0"
            >
              <p className="font-display text-[42px] leading-none sm:text-[64px]">
                {stat.value}
                <span className="text-accent">{stat.suffix}</span>
              </p>
              <div className="sm:text-right">
                <p className="text-[12px]">{stat.label}</p>
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">
                  {stat.sub}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between py-5 font-mono text-[9px] uppercase tracking-[0.22em] text-muted">
          <span className="flex items-center gap-3">
            <span className="h-px w-8 bg-fg/40" />
            Faites défiler
          </span>
          <a href={profile.cv} target="_blank" rel="noreferrer" className="text-fg hover:text-accent">
            CV PDF ↗
          </a>
        </div>
      </div>
    </section>
  )
}
