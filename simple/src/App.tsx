import { useCallback, useEffect, useState } from "react"
import Preloader from "./components/Preloader"
import Cursor from "./components/Cursor"
import ScrollProgress from "./components/ScrollProgress"
import Nav from "./components/Nav"
import Hero from "./components/Hero"
import Marquee from "./components/Marquee"
import About from "./components/About"
import Skills from "./components/Skills"
import Services from "./components/Services"
import Projects from "./components/Projects"
import Gallery from "./components/Gallery"
import Quote from "./components/Quote"
import Journey from "./components/Journey"
import Certifications from "./components/Certifications"
import Contact from "./components/Contact"
import Footer from "./components/Footer"
import { scrollToSection, useGlobalScrollEffects, useSmoothScroll } from "./lib/animations"

export default function App() {
  const [ready, setReady] = useState(false)

  useSmoothScroll()
  useGlobalScrollEffects(ready)

  useEffect(() => {
    document.body.classList.add("is-loading")
    return () => document.body.classList.remove("is-loading")
  }, [])

  useEffect(() => {
    if (ready) document.body.classList.remove("is-loading")
  }, [ready])

  // Tous les liens d'ancre passent par le scroll lissé
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return
      const link = (event.target as Element | null)?.closest?.('a[href^="#"]')
      if (!link) return
      const href = link.getAttribute("href")
      if (!href || href.length < 2) return
      if (!document.querySelector(href)) return
      event.preventDefault()
      scrollToSection(href)
    }

    document.addEventListener("click", onClick)
    return () => document.removeEventListener("click", onClick)
  }, [])

  const handleLoaded = useCallback(() => setReady(true), [])

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div className="grain" aria-hidden="true" />

      <a
        href="#accueil"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[95] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-ink"
      >
        Aller au contenu
      </a>

      {!ready && <Preloader onDone={handleLoaded} />}

      <Cursor />
      <ScrollProgress />
      <Nav />
    
      <main className="relative z-10">
        <Hero ready={ready} />
        <div className="mt-3 sm:mt-4">
          <Marquee />
        </div>
        <About />
        <Skills />
        <Services />
        <Projects />
        <Gallery />
        <Quote />
        <Journey />
        <Certifications />
        <Contact />
      </main>

      <Footer />
    </div>
  )
}
