import SplitHeading from "./SplitHeading"
import { aboutPoints, profile } from "../data"

const stats = [
  { value: "03", label: "année d'ingénierie", sub: "ENSPY — Art numérique" },
  { value: "02", label: "stages", sub: "Développement & électronique" },
  { value: "20+", label: "technologies", sub: "Web, IA, 3D" },
]

export default function About() {
  return (
    <section id="apropos" className="section">
      <div className="shell grid gap-12 lg:grid-cols-12 lg:gap-10">
        <aside className="lg:col-span-4">
          <div className="flex items-baseline justify-between border-b border-line/12 pb-3">
            <span className="mono-label">À propos</span>
            <span className="mono-label">Depuis 2024</span>
          </div>

          <div className="pointer-events-none mt-4 font-display text-[110px] leading-none text-outline sm:text-[150px]">
            01
          </div>

          <div className="portrait-frame mt-2 max-w-[330px] overflow-hidden">
            <img
              src="/simple/portrait.webp"
              alt="Bryan JUN GUCK"
              className="h-[300px] w-full object-cover object-top sm:h-[360px]"
              loading="lazy"
            />
            <div className="flex items-center justify-between border-t border-line/12 px-4 py-3">
              <div>
                <p className="signature text-2xl">Bryan</p>
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">
                  {profile.role}
                </p>
              </div>
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">
                Yaoundé
              </span>
            </div>
          </div>

          <div className="mt-6 space-y-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
            <p className="flex justify-between border-b border-line/12 pb-2">
              <span>École</span>
              <span className="text-right text-fg">ENSPY</span>
            </p>
            <p className="flex justify-between border-b border-line/12 pb-2">
              <span>Langues</span>
              <span className="text-right text-fg">FR · EN · ZH</span>
            </p>
            <p className="flex justify-between">
              <span>Disponible</span>
              <span className="text-right text-fg">Février 2027</span>
            </p>
          </div>
        </aside>

        <div className="lg:col-span-8">
          <SplitHeading
            text="Je relie le code, l'image et le mouvement pour que l'idée tienne debout."
            highlight={["mouvement", "debout."]}
            className="display-lg max-w-3xl"
          />

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <p className="text-[14.5px] leading-relaxed text-muted">
              Élève ingénieur en intelligence artificielle à l'ENSPY, filière Art Numérique,
              j'ai commencé par démonter des objets et écrire mes premiers scripts. Aujourd'hui
              je passe du prototype au site en production sans perdre le souci du détail.
            </p>
            <p className="text-[14.5px] leading-relaxed text-muted">
              Mon terrain de jeu : des interfaces React propres, des scripts Python qui font
              parler les données, des scènes 3D et des animations qui donnent du relief. J'aime
              les projets où la technique et le design avancent ensemble.
            </p>
          </div>

          <ul className="mt-10 grid gap-0 border-t border-line/12 sm:grid-cols-3">
            {aboutPoints.map((point, index) => (
              <li
                key={point}
                className="border-b border-line/12 py-5 sm:border-b-0 sm:border-r sm:pr-4 last:sm:border-r-0 sm:pl-4 sm:first:pl-0"
              >
                <span className="font-mono text-[10px] text-accent">0{index + 1}</span>
                <p className="mt-2 text-[13px] leading-relaxed">{point}</p>
              </li>
            ))}
          </ul>

          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {stats.map((stat) => (
              <div key={stat.label} className="border-t border-line/12 pt-4">
                <p className="font-display text-[46px] leading-none">{stat.value}</p>
                <p className="mt-2 text-[12px]">{stat.label}</p>
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
                  {stat.sub}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <a href={profile.cv} target="_blank" rel="noreferrer" className="btn-solid">
              Télécharger le CV
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 3v12m0 0 4.5-4.5M12 15 7.5 10.5M4 20h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
            <a href={profile.linkedin} target="_blank" rel="noreferrer" className="btn-line">
              LinkedIn ↗
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
