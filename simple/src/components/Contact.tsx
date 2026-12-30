import { useState } from "react"
import { profile } from "../data"

const today = () =>
  new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })

export default function Contact() {
  const [status, setStatus] = useState<"idle" | "sent">("idle")
  const [copied, setCopied] = useState(false)

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get("name") ?? "")
    const email = String(data.get("email") ?? "")
    const subject = String(data.get("subject") ?? "Prise de contact")
    const message = String(data.get("message") ?? "")
    const body = `Bonjour Bryan,\n\n${message}\n\n—\n${name}\n${email}`
    window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    setStatus("sent")
  }

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section id="contact" className="relative overflow-hidden border-t border-line/12 py-16 sm:py-20 lg:py-24">
      <div className="shell relative">
        <div className="grid gap-12 lg:grid-cols-[0.82fr_1.18fr] lg:items-start lg:gap-14">
          <div className="lg:sticky lg:top-24">
            <div className="flex items-center justify-between border-b border-line/12 pb-3">
              <span className="mono-label">08 / Contact</span>
              <span className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.18em] text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                Disponible
              </span>
            </div>

            <h2 className="mt-6 display-lg">
              Écrivez
              <br />
              <span className="text-accent">moi.</span>
            </h2>

            <p className="mt-6 max-w-sm text-[14px] leading-relaxed text-muted">
              Un stage, un site, une idée à prototyper ? Une lettre suffit — je réponds
              généralement dans la journée.
            </p>

            <div className="mt-10">
              {[
                { label: "E-mail", value: profile.email, href: `mailto:${profile.email}` },
                { label: "Téléphone", value: profile.phone, href: `tel:${profile.phoneHref}` },
                { label: "LinkedIn", value: "bryan-jun-guck", href: profile.linkedin },
                { label: "CV", value: "PDF — 2026", href: profile.cv },
              ].map((row) => (
                <a
                  key={row.label}
                  href={row.href}
                  target={row.href.startsWith("http") ? "_blank" : undefined}
                  rel="noreferrer"
                  className="group flex items-baseline justify-between gap-4 border-b border-line/12 py-3 transition-colors hover:border-fg"
                >
                  <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted">
                    {row.label}
                  </span>
                  <span className="text-right text-[13px] group-hover:text-accent">{row.value} ↗</span>
                </a>
              ))}
            </div>

            <button
              type="button"
              onClick={copyEmail}
              className="mt-6 font-mono text-[10px] uppercase tracking-[0.16em] text-muted underline decoration-line/30 underline-offset-4 transition-colors hover:text-fg"
            >
              {copied ? "Adresse copiée ✓" : "Copier l'e-mail"}
            </button>
          </div>

          {/* ——— Lettre ——— */}
          <div className="relative w-full lg:rotate-[-1.1deg] lg:transition-transform lg:duration-700 lg:hover:rotate-0">
            <div aria-hidden="true" className="absolute -top-2.5 left-6 right-6 z-10 flex justify-between">
              {Array.from({ length: 14 }).map((_, index) => (
                <span key={index} className="h-4 w-4 rounded-full bg-bg" />
              ))}
            </div>

            <div className="relative border border-[#15171b]/25 bg-[#f6f2e7] text-[#15171b] shadow-[0_40px_80px_-40px_rgba(0,0,0,0.7)] ring-1 ring-[#15171b]/5">
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-7 top-0 w-px bg-[#b24a34]/30 sm:left-10"
              />

              <div className="relative px-6 pb-7 pt-9 sm:px-11 sm:pb-9">
                <div className="flex items-start justify-between gap-4 border-b border-dashed border-[#15171b]/25 pb-5">
                  <div>
                    <p className="font-mono text-[8px] uppercase tracking-[0.24em] text-[#15171b]/45">
                      Courrier n° 08 — Yaoundé
                    </p>
                    <p className="mt-3 font-serif text-[27px] italic leading-[0.95] sm:text-[32px]">
                      À l'attention de Bryan,
                    </p>
                    <p className="mt-3 max-w-[260px] font-mono text-[8px] uppercase leading-relaxed tracking-[0.16em] text-[#15171b]/45">
                      Développeur & créatif numérique — ENSPY, filière Art numérique
                    </p>
                  </div>

                  <div className="relative hidden shrink-0 rotate-[8deg] rounded-full border-2 border-[#b24a34]/60 p-[3px] sm:block">
                    <div className="flex h-[74px] w-[74px] flex-col items-center justify-center rounded-full border border-[#b24a34]/60 text-center text-[#b24a34]">
                      <span className="font-mono text-[6px] uppercase tracking-[0.2em]">Reçu</span>
                      <span className="font-serif text-[19px] italic leading-none">2026</span>
                      <span className="font-mono text-[5px] uppercase tracking-[0.18em]">ENSPY</span>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="pt-6">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <label className="block">
                      <span className="letter-label">Votre nom</span>
                      <input
                        name="name"
                        type="text"
                        required
                        autoComplete="name"
                        placeholder="Nom et prénom"
                        className="letter-field"
                      />
                    </label>
                    <label className="block">
                      <span className="letter-label">Votre e-mail</span>
                      <input
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="vous@exemple.com"
                        className="letter-field"
                      />
                    </label>
                  </div>

                  <label className="mt-5 block">
                    <span className="letter-label">Objet du courrier</span>
                    <input
                      name="subject"
                      type="text"
                      placeholder="Stage, projet, collaboration…"
                      className="letter-field"
                    />
                  </label>

                  <label className="mt-5 block">
                    <span className="letter-label">Le message</span>
                    <textarea
                      name="message"
                      required
                      rows={4}
                      placeholder="Quelques lignes suffisent…"
                      className="letter-field resize-none leading-[1.9]"
                    />
                  </label>

                  <p className="mt-3 -rotate-[2deg] font-serif text-[16px] italic text-[#b24a34]">
                    réponse sous 24 h, promis.
                  </p>

                  <button
                    type="submit"
                    className="group mt-6 flex w-full items-center justify-between gap-4 bg-[#15171b] px-5 py-4 text-[#f3efe5] transition-colors duration-300 hover:bg-[#b24a34]"
                  >
                    <span className="font-display text-[17px] uppercase tracking-[0.06em] sm:text-[19px]">
                      Envoyer la lettre
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#f3efe5]/40 transition-transform duration-300 group-hover:rotate-45">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M7 17 17 7M9 7h8v8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </button>

                  <p className="mt-3 font-mono text-[8px] uppercase leading-relaxed tracking-[0.14em] text-[#15171b]/45">
                    {status === "sent"
                      ? "Votre messagerie s'ouvre avec la lettre pré-remplie."
                      : "Ouvre votre messagerie — aucune donnée n'est stockée en ligne."}
                  </p>
                </form>

                <div className="mt-7 flex items-end justify-between gap-4 border-t border-dashed border-[#15171b]/25 pt-4">
                  <p className="font-mono text-[8px] uppercase tracking-[0.18em] text-[#15171b]/45">
                    {today()}
                  </p>
                  <p className="signature text-[26px] leading-none text-[#15171b]/85">Bryan</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
