import { navItems, profile } from "../data"
import { scrollToSection } from "../lib/animations"

export default function Footer() {
  return (
    <footer className="relative border-t border-line/12">
      <div className="shell py-12 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_0.7fr]">
          <div>
            <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-muted">
              Portfolio — 2026
            </p>
            <p className="mt-4 font-display text-[clamp(2.6rem,7vw,6rem)] uppercase leading-[0.85]">
              Bryan
              <br />
              JUN GUCK
            </p>
            <p className="mt-5 max-w-sm text-[13px] leading-relaxed text-muted">
              Élève ingénieur en IA à l'ENSPY. Interfaces web, expériences 3D et outils qui
              rendent les idées concrètes.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8">
            <div>
              <p className="mono-label">Navigation</p>
              <ul className="mt-4 space-y-2">
                {navItems.map((item) => (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      onClick={(event) => {
                        event.preventDefault()
                        scrollToSection(item.href)
                      }}
                      className="text-[13px] text-muted transition-colors hover:text-fg"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mono-label">Contact</p>
              <ul className="mt-4 space-y-2">
                <li>
                  <a
                    href={`mailto:${profile.email}`}
                    className="break-all text-[13px] text-muted transition-colors hover:text-fg"
                  >
                    {profile.email}
                  </a>
                </li>
                <li>
                  <a
                    href={`tel:${profile.phoneHref}`}
                    className="text-[13px] text-muted transition-colors hover:text-fg"
                  >
                    {profile.phone}
                  </a>
                </li>                <li>
                  <a
                    href={profile.github}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[13px] text-muted transition-colors hover:text-fg"
                  >
                    GitHub ↗
                  </a>
                </li>
                <li>
                  <a
                    href={profile.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[13px] text-muted transition-colors hover:text-fg"
                  >
                    LinkedIn ↗
                  </a>
                </li>
                <li>
                  <a
                    href={profile.cv}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[13px] text-muted transition-colors hover:text-fg"
                  >
                    CV PDF ↗
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-line/12 pt-5 font-mono text-[9px] uppercase tracking-[0.18em] text-muted sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {profile.fullName} — Tous droits réservés
          </p>
          <div className="flex items-center gap-5">
            <a href="/?version=jun" className="text-fg transition-colors hover:text-accent">Version Jun, en 3D ↗</a>
            <button
              type="button"
              onClick={() => scrollToSection("#accueil", 0)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-line/25 text-fg transition-colors hover:border-fg"
              aria-label="Retour en haut"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 19V5m0 0-6 6m6-6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
