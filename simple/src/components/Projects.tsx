import { useEffect, useRef } from "react"
import { gsap, prefersReducedMotion } from "../lib/animations"
import ProjectCover from "./ProjectCover"
import Tilt from "./Tilt"
import { projects } from "../data"

export default function Projects() {
  const pinRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const counterRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (prefersReducedMotion()) return
    const pin = pinRef.current
    const track = trackRef.current
    if (!pin || !track) return

    const mm = gsap.matchMedia()
    mm.add("(min-width: 1024px)", () => {
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth + 40)
      const tween = gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: pin,
          start: "top top",
          end: () => `+=${distance() + window.innerHeight * 0.3}`,
          pin: true,
          scrub: 0.7,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (progressRef.current) {
              progressRef.current.style.transform = `scaleX(${Math.max(0.02, self.progress)})`
            }
            if (counterRef.current) {
              const current = Math.min(
                projects.length,
                Math.max(1, Math.ceil(self.progress * projects.length)),
              )
              counterRef.current.textContent = String(current).padStart(2, "0")
            }
          },
        },
      })
      return () => {
        tween.scrollTrigger?.kill()
        tween.kill()
        gsap.set(track, { x: 0 })
      }
    })
    return () => mm.revert()
  }, [])

  return (
    <section id="projets" className="section !border-t-0">
      <div
        ref={pinRef}
        className="flex flex-col justify-center py-12 lg:min-h-screen lg:py-0"
      >
        <div className="shell flex flex-col gap-5 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="mono-label">Projets</span>
            <h2 className="display-lg mt-3">
              Travaux <span className="text-accent">récents</span>
            </h2>
          </div>
          <p className="max-w-xs text-[13px] leading-relaxed text-muted">
            Études, stages et projets personnels — une sélection de ce que j'ai construit.
          </p>
        </div>

        <div className="overflow-x-auto pb-4 no-scrollbar lg:overflow-visible lg:pb-0">
          <div
            ref={trackRef}
            className="flex w-max snap-x snap-mandatory gap-4 px-4 sm:gap-5 sm:px-6 lg:px-8"
          >
            {projects.map((project) => (
              <Tilt
                key={project.index}
                className="w-[85vw] shrink-0 snap-center sm:w-[420px] lg:w-[470px]"
                strength={4}
              >
                <article className="card-contrast group flex h-full flex-col overflow-hidden">
                  <div className="relative h-[220px] overflow-hidden border-b border-contrast-fg/10">
                    <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-105">
                      <ProjectCover variant={project.variant} title={project.title} accent={project.accent} />
                    </div>
                    <span className="absolute left-4 top-4 rounded-full bg-white/70 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-[#0b0f14]/70 backdrop-blur-sm">
                      {project.year}
                    </span>
                    <span className="absolute right-4 top-4 rounded-full bg-white/70 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-[#0b0f14]/45 backdrop-blur-sm">
                      {project.index}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-contrast-fg/50">
                      {project.role}
                    </span>
                    <h3 className="mt-2 font-display text-[26px] uppercase leading-none">
                      {project.title}
                    </h3>
                    <p className="mt-1 text-[12px] text-contrast-fg/50">{project.subtitle}</p>
                    <p className="mt-4 min-h-[64px] text-[13px] leading-relaxed text-contrast-fg/70">
                      {project.description}
                    </p>

                    {project.url && (
                      <a
                        href={project.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.16em] text-contrast-fg/60 underline decoration-contrast-fg/25 underline-offset-4 transition-colors hover:text-contrast-fg"
                      >
                        Voir le projet ↗
                      </a>
                    )}

                    <div className="mt-auto flex items-end justify-between gap-4 border-t border-contrast-fg/15 pt-4">
                      <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[9px] uppercase tracking-[0.12em] text-contrast-fg/50">
                        {project.tags.map((tag) => (
                          <span key={tag}>{tag}</span>
                        ))}
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-contrast-fg text-contrast transition-transform duration-300 group-hover:rotate-45">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M7 17 17 7M9 7h8v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                    </div>
                  </div>
                </article>
              </Tilt>
            ))}
          </div>
        </div>

        <div className="shell mt-6 flex items-center gap-5">
          <span className="font-mono text-[10px] tabular-nums">
            <span ref={counterRef}>01</span>
            <span className="text-muted"> / {String(projects.length).padStart(2, "0")}</span>
          </span>
          <div className="h-px flex-1 bg-line/15">
            <div ref={progressRef} className="h-px w-full origin-left scale-x-[0.02] bg-fg" />
          </div>
          <span className="hidden font-mono text-[9px] uppercase tracking-[0.18em] text-muted sm:block">
            Défiler
          </span>
        </div>
      </div>
    </section>
  )
}
