import { languages, skillGroups, type Skill } from "../data"

const featuredNames = [
  "React",
  "TypeScript",
  "JavaScript",
  "Python",
  "Node.js",
  "PHP",
  "C++",
  "Three.js",
  "GSAP",
  "Blender",
  "Unity",
  "Figma",
  "Docker",
  "Git",
  "MongoDB",
  "Arduino",
]

const allSkills = skillGroups.flatMap((group) => group.items)
const featured = featuredNames
  .map((name) => allSkills.find((skill) => skill.name === name))
  .filter((skill): skill is Skill => Boolean(skill))

export default function Skills() {
  return (
    <section id="competences" className="section">
      <div className="shell">
        <div className="flex flex-col gap-5 border-b border-line/12 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="mono-label">Stack</span>
            <h2 className="display-lg mt-3">
              La boîte <span className="text-accent">à outils</span>
            </h2>
          </div>
          <p className="max-w-xs text-[13px] leading-relaxed text-muted">
            Du prototype à la mise en production : front, back, IA, 3D et outils de
            collaboration.
          </p>
        </div>

        <div data-reveal className="mt-2 grid sm:grid-cols-2 sm:gap-x-10">
          {featured.map((skill, index) => (
            <div
              key={skill.name}
              className="group flex items-center gap-4 border-b border-line/12 py-3.5 transition-colors hover:bg-fg/[0.03]"
            >
              <span className="font-mono text-[9px] text-muted">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center text-fg/80">
                <svg viewBox="0 0 24 24" className="h-full w-full fill-current" aria-hidden="true">
                  <path d={skill.icon.path} />
                </svg>
              </span>
              <span className="font-display text-[22px] uppercase leading-none">{skill.name}</span>
              <span className="ml-auto font-mono text-[9px] uppercase tracking-[0.14em] text-muted opacity-0 transition-opacity group-hover:opacity-100">
                outil
              </span>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="mono-label">Également</p>
            <p className="mt-3 text-[12.5px] leading-relaxed text-muted">
              C · Java · Lua · Kubernetes · MySQL · CMake · Tailwind · RAG · embeddings
            </p>
          </div>
          {languages.map((language) => (
            <div key={language.name}>
              <div className="flex items-baseline justify-between">
                <p className="mono-label !text-fg">{language.name}</p>
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
                  {language.level}
                </p>
              </div>
              <div className="mt-3 h-px w-full bg-line/12">
                <div className="h-px bg-accent" style={{ width: `${language.value}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
