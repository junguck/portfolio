/**
 * Palier de rendu, choisi une fois par visite.
 * - "high"   : ordinateur, 3D complète
 * - "low"    : téléphone ou machine modeste, 3D allégée
 * - "static" : mouvement réduit, économie de données ou pas de WebGL2 → images fixes
 * Pour tester : ?qualite=high | low | static
 */
export type Tier = "high" | "low" | "static"

let cached: Tier | null = null

function hasWebGL2() {
  try {
    const gl = document
      .createElement("canvas")
      .getContext("webgl2", { failIfMajorPerformanceCaveat: true })
    if (!gl) return false
    gl.getExtension("WEBGL_lose_context")?.loseContext()
    return true
  } catch {
    return false
  }
}

export function getTier(): Tier {
  if (cached) return cached
  const forced = new URLSearchParams(window.location.search).get("qualite")
  if (forced === "high" || forced === "low" || forced === "static") return (cached = forced)

  const nav = navigator as Navigator & {
    deviceMemory?: number
    connection?: { saveData?: boolean }
  }
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  if (reduced || nav.connection?.saveData || !hasWebGL2()) return (cached = "static")

  const modest =
    window.matchMedia("(pointer: coarse)").matches ||
    window.innerWidth < 820 ||
    (nav.deviceMemory ?? 8) <= 4 ||
    navigator.hardwareConcurrency <= 4
  return (cached = modest ? "low" : "high")
}
