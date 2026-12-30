import { journey } from "../data"

export default function Journey() {
  return (
    <section id="parcours" className="section">
      <div className="shell grid gap-10 lg:grid-cols-[0.78fr_1.22fr] lg:gap-16">
        <div className="self-start lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between border-b border-line/12 pb-3">
            <span className="mono-label">Parcours</span>
            <span className="mono-label">2023 — 2026</span>
          </div>

          <h2 className="mt-6 display-lg">
            Le
            <br />
            <span className="text-accent">chemin</span>
          </h2>

          <p className="mt-6 max-w-sm text-[14px] leading-relaxed text-muted">
            De l'électronique à l'intelligence artificielle, en passant par le web et la 3D.
            Chaque étape a ajouté un outil à la caisse.
          </p>

          <div className="mt-10 hidden items-center gap-3 lg:flex">
            <span className="h-px w-10 bg-accent" />
            <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted">
              Défiler pour remonter le fil
            </span>
          </div>
        </div>

        <div className="relative">
          <span aria-hidden="true" className="absolute bottom-0 left-[3px] top-2 hidden w-px bg-line/20 sm:block" />
          {journey.map((step, index) => (
            <article
              key={step.title}
              data-reveal
              className="group relative border-b border-line/12 py-7 opacity-0 sm:pl-10"
            >
              <span
                aria-hidden="true"
                className="absolute left-0 top-[38px] hidden h-[7px] w-[7px] rounded-full border border-line/40 bg-bg transition-colors duration-300 group-hover:bg-accent sm:block"
              />

              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <p className="font-display text-[34px] uppercase leading-none sm:text-[42px]">
                  {step.period}
                </p>
                <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted">
                  {step.tag}
                </span>
              </div>

              <h3 className="mt-4 font-display text-[26px] uppercase leading-tight transition-colors duration-300 group-hover:text-accent sm:text-[32px]">
                {step.title}
              </h3>
              <p className="mt-1 text-[13px] text-fg/85">
                {step.org} <span className="text-muted">— {step.place}</span>
              </p>
              <p className="mt-3 max-w-2xl text-[13.5px] leading-relaxed text-muted">
                {step.description}
              </p>

              <span className="absolute right-0 top-7 font-mono text-[9px] text-muted/60">
                0{index + 1}
              </span>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
