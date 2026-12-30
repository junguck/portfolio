/**
 * Alphabet dérivé du logotype Shun : blocs de 284 × 460, graisse 58, contreformes en arche.
 * Ligne de base à y = 0, l'axe des y descend (repère SVG). s, h, u, n, b, y viennent du logo ;
 * les autres lettres suivent la même construction.
 */
export const GLYPHS: Record<string, { w: number; d: string }> = {
  a: { w: 284, d: "M0 -460H284V0H0V-259H154.5C193.99 -259 226 -291.01 226 -330.5C226 -369.99 193.99 -402 154.5 -402H0ZM129.5 -201H154.5C193.99 -201 226 -168.99 226 -129.5C226 -90.01 193.99 -58 154.5 -58H129.5C90.01 -58 58 -90.01 58 -129.5C58 -168.99 90.01 -201 129.5 -201Z" },
  b: { w: 284, d: "M0 0H284V-460H58V-690H0ZM226 -318V-142C226 -95.61 188.39 -58 142 -58C95.61 -58 58 -95.61 58 -142V-318C58 -364.39 95.61 -402 142 -402C188.39 -402 226 -364.39 226 -318Z" },
  c: { w: 268, d: "M0 0H268V-58H142C95.61 -58 58 -95.61 58 -142V-318C58 -364.39 95.61 -402 142 -402H268V-460H0Z" },
  g: { w: 284, d: "M0 -460H284V200H0V142H226V0H0ZM226 -318V-142C226 -95.61 188.39 -58 142 -58C95.61 -58 58 -95.61 58 -142V-318C58 -364.39 95.61 -402 142 -402C188.39 -402 226 -364.39 226 -318Z" },
  h: { w: 284, d: "M0 0H58V-318C58 -364.39 95.61 -402 142 -402C188.39 -402 226 -364.39 226 -318V0H284V-460H58V-690H0Z" },
  j: { w: 158, d: "M100 -460H158V200H0V142H100ZM100 -632H158V-574H100Z" },
  k: { w: 288, d: "M0 0H58V-201C155 -201 230 -126 230 0H288C288 -108 240 -190 160 -230C240 -270 288 -352 288 -460H230C230 -334 155 -259 58 -259V-690H0Z" },
  n: { w: 284, d: "M0 0H58V-318C58 -364.39 95.61 -402 142 -402C188.39 -402 226 -364.39 226 -318V0H284V-460H0Z" },
  r: { w: 214, d: "M0 0H58V-318C58 -364.39 95.61 -402 142 -402H214V-460H0Z" },
  s: { w: 284, d: "M0 0H284V-259H129.5C90.01 -259 58 -291.01 58 -330.5C58 -369.99 90.01 -402 129.5 -402H284V-460H0V-201H154.5C193.99 -201 226 -168.99 226 -129.5C226 -90.01 193.99 -58 154.5 -58H0Z" },
  u: { w: 284, d: "M284 -460H226V-142C226 -95.61 188.39 -58 142 -58C95.61 -58 58 -95.61 58 -142V-460H0V0H284Z" },
  y: { w: 284, d: "M284 -460H226V-142C226 -95.61 188.39 -58 142 -58C95.61 -58 58 -95.61 58 -142V-460H0V0H226V200H284Z" },
}

export const GLYPH_GAP = 74
export const WORD_GAP = 210

/** Place chaque lettre d'un mot ; renvoie les tracés positionnés et la largeur totale. */
export function layoutWord(text: string) {
  let x = 0
  const letters: { char: string; x: number; w: number; d: string }[] = []
  for (const char of text) {
    if (char === " ") {
      x += WORD_GAP
      continue
    }
    const glyph = GLYPHS[char]
    if (!glyph) continue
    letters.push({ char, x, ...glyph })
    x += glyph.w + GLYPH_GAP
  }
  return { letters, width: Math.max(0, x - GLYPH_GAP) }
}

/** Symbole Shun : la porte entrouverte. viewBox « 0 0 700 700 ». */
export const SHUN_SYMBOL =
  "M0 700H338L338 180.47C341.96 180.16 345.96 180 350 180C432.84 180 500 247.16 500 330V700H700V0H0ZM321 481.6C321 488.78 315.18 494.6 308 494.6C300.82 494.6 295 488.78 295 481.6C295 474.42 300.82 468.6 308 468.6C315.18 468.6 321 474.42 321 481.6Z"
