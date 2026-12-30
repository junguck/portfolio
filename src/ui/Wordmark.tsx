import { layoutWord } from "./glyphs"

/** Mot dessiné dans l'alphabet du logotype Shun (« shun », « bryan », « bryan jun guck »…). */
export default function Wordmark({ text, className, title }: { text: string; className?: string; title?: string }) {
  const { letters, width } = layoutWord(text)
  const hasDescender = /[gjy]/.test(text)
  return (
    <svg
      viewBox={`0 -690 ${width} ${hasDescender ? 890 : 690}`}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      fill="currentColor"
    >
      {letters.map((letter, index) => (
        <path key={index} data-letter d={letter.d} transform={`translate(${letter.x} 0)`} fillRule="evenodd" />
      ))}
    </svg>
  )
}
