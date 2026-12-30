import { useEffect, useState } from "react"
import { navItems, profile } from "../data"
import { scrollToSection } from "../lib/animations"
import ThemeToggle from "./ThemeToggle"

export default function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState("accueil")
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    const sections = navItems
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el))
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setActive(entry.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    )
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [open])

  const go = (href: string) => (event: React.MouseEvent) => {
    event.preventDefault()
    setOpen(false)
    window.setTimeout(() => scrollToSection(href), open ? 140 : 0)
  }

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-[65] transition-colors duration-500 ${
          scrolled || open ? "border-b border-line/12 bg-bg/90 backdrop-blur-md" : "border-b border-transparent"
        }`}
      >
        <div className="shell flex h-[68px] items-center justify-between">
          <a
            href="#accueil"
            onClick={go("#accueil")}
            className="group flex items-baseline gap-3"
            aria-label="Retour en haut"
          >
            <span className="font-display text-[22px] leading-none tracking-tight">BJG</span>
            <span className="hidden font-mono text-[9px] uppercase tracking-[0.22em] text-muted sm:block">
              Portfolio · 2026
            </span>
          </a>

          <nav className="hidden items-center gap-7 lg:flex" aria-label="Navigation principale">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={go(item.href)}
                className={`font-mono text-[10px] uppercase tracking-[0.2em] transition-colors ${
                  active === item.id ? "text-fg" : "text-muted hover:text-fg"
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <a href="/?version=jun" className="hidden whitespace-nowrap px-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted transition-colors hover:text-fg sm:block">
              Version Jun
            </a>
            <ThemeToggle />
            <a
              href={`mailto:${profile.email}`}
              className="btn-solid hidden !px-5 !py-2.5 sm:inline-flex"
            >
              Parlons-en
            </a>
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line/25 lg:hidden"
              aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
              aria-expanded={open}
            >
              <span className="relative block h-3 w-4">
                <span
                  className={`absolute left-0 block h-px w-full bg-fg transition-transform duration-300 ${
                    open ? "top-1.5 rotate-45" : "top-0"
                  }`}
                />
                <span
                  className={`absolute left-0 block h-px w-full bg-fg transition-all duration-300 ${
                    open ? "top-1.5 -rotate-45" : "top-3"
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      <div
        aria-hidden={!open}
        inert={!open}
        className={`fixed inset-0 z-[64] overflow-y-auto bg-bg transition-opacity duration-300 lg:hidden ${
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div className="shell flex min-h-full flex-col justify-between pb-10 pt-24">
          <nav className="flex flex-col" aria-label="Navigation mobile">
            {navItems.map((item, index) => (
              <a
                key={item.id}
                href={item.href}
                onClick={go(item.href)}
                className="flex items-baseline justify-between border-b border-line/12 py-3"
              >
                <span className="display-md">{item.label}</span>
                <span className="font-mono text-[10px] text-muted">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </a>
            ))}
          </nav>
          <a href="/?version=jun" className="mt-8 font-mono text-[11px] uppercase tracking-[0.2em] text-fg">
            Passer à la version Jun ↗
          </a>
          <div className="mt-6 flex items-center justify-between">
            <a href={`mailto:${profile.email}`} className="font-mono text-[11px] text-muted">
              {profile.email}
            </a>
            <ThemeToggle />
          </div>
        </div>
      </div>
    </>
  )
}
