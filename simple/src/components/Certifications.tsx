import { certifications } from "../data"

export default function Certifications() {
  return (
    <section id="certifications" className="section">
      <div className="shell">
        <div className="flex flex-col gap-5 border-b border-line/12 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="mono-label">07 / Certifications</span>
            <h2 className="display-lg mt-3">
              Toujours <span className="text-accent">en apprentissage</span>
            </h2>
          </div>
          <p className="max-w-xs text-[13px] leading-relaxed text-muted">
            Formations suivies en parallèle des cours, pour garder la main sur les outils qui
            bougent.
          </p>
        </div>

        <div>
          {certifications.map((certificate) => (
            <article
              key={certificate.title}
              data-reveal
              className="group grid gap-3 border-b border-line/12 py-7 opacity-0 sm:grid-cols-[160px_1fr_120px] sm:items-baseline sm:gap-8"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                {certificate.issuer}
              </p>
              <div>
                <h3 className="font-display text-[26px] uppercase leading-none transition-colors group-hover:text-accent sm:text-[32px]">
                  {certificate.title}
                </h3>
                <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed text-muted">
                  {certificate.note}
                </p>
              </div>
              <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted sm:justify-end sm:text-right">
                {certificate.date.startsWith("En cours") && (
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                )}
                {certificate.date}
              </span>
            </article>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 font-mono text-[9px] uppercase tracking-[0.18em] text-muted">
          <span>Hugging Face — NLP Course (en cours) &amp; Fundamentals of Agents</span>
          <span>D'autres formations arrivent</span>
        </div>
      </div>
    </section>
  )
}
