import { useLayoutEffect, useRef } from "react"
import { gsap, prefersReducedMotion } from "../lib/animations"

type SplitHeadingProps = {
  text: string
  highlight?: string[]
  className?: string
  as?: "h1" | "h2" | "h3"
}

function normalise(word: string) {
  return word.replace(/[.,:;!?—–]/g, "").toLowerCase()
}

export default function SplitHeading({
  text,
  highlight = [],
  className = "",
  as = "h2",
}: SplitHeadingProps) {
  const ref = useRef<HTMLHeadingElement>(null)
  const Tag = as as "h2"

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const el = ref.current
    if (!el) return

    const ctx = gsap.context(() => {
      const words = el.querySelectorAll<HTMLElement>("[data-word]")
      gsap.set(words, { yPercent: 118, rotate: 5, opacity: 0 })
      gsap.to(words, {
        yPercent: 0,
        rotate: 0,
        opacity: 1,
        duration: 1.2,
        ease: "expo.out",
        stagger: 0.055,
        scrollTrigger: { trigger: el, start: "top 92%", once: true },
      })
    }, el)

    return () => ctx.revert()
  }, [text])

  const highlighted = highlight.map(normalise)

  return (
    <Tag ref={ref} className={className}>
      {text.split(" ").map((word, index) => (
        <span key={`${word}-${index}`}>
          <span className="inline-block overflow-hidden pb-[0.09em] align-bottom">
            <span
              data-word
              className={`inline-block will-change-transform ${
                highlighted.includes(normalise(word)) ? "accent-text" : ""
              }`}
            >
              {word}
            </span>
          </span>
          {" "}
        </span>
      ))}
    </Tag>
  )
}
