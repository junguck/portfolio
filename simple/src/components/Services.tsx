import { services } from "../data"

const icons: Record<string, React.ReactNode> = {
  code: <path d="m9 8-4 4 4 4M15 8l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />,
  design: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9 15V9h3.5a3 3 0 0 1 0 6H9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  ai: (
    <>
      <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  cube: (
    <>
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="m4.3 7.7 7.7 4.4 7.7-4.4M12 12.1V21" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </>
  ),
}

export default function Services() {
  return (
    <section id="services" className="section">
      <div className="shell">
        <div className="mx-auto max-w-3xl text-center">
          <span className="mono-label">Services</span>
          <h2 className="display-lg mt-4">
            Ce que je <span className="text-accent">construis</span>
          </h2>
          <p className="mx-auto mt-5 max-w-md text-[13.5px] leading-relaxed text-muted">
            Des missions courtes ou longues, en solo ou en équipe — même attention au détail.
          </p>
          <span className="mx-auto mt-8 block h-px w-16 bg-accent" />
        </div>

        <div className="mt-12 grid border-t border-line/12 sm:grid-cols-2">
          {services.map((service, index) => (
            <a
              key={service.title}
              href="#contact"
              className={`group flex flex-col justify-between border-b border-line/12 py-8 pr-4 transition-colors duration-300 hover:bg-fg hover:text-bg sm:p-8 ${
                index % 2 === 0 ? "sm:border-r" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] opacity-60">
                  0{index + 1}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-current/20 transition-transform duration-300 group-hover:rotate-45">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M7 17 17 7M9 7h8v8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>

              <div className="mt-10">
                <span className="inline-flex opacity-80">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    {icons[service.icon]}
                  </svg>
                </span>
                <h3 className="display-md mt-4">{service.title}</h3>
                <p className="mt-3 max-w-sm text-[13.5px] leading-relaxed opacity-70">
                  {service.description}
                </p>
                <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[9px] uppercase tracking-[0.14em] opacity-60">
                  {service.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
