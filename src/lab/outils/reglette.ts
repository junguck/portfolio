/** Une vraie ligne de temps à tirer (curseur natif, donc utilisable au clavier), avec ses repères. */
export function creerReglette(hote: HTMLElement, nom: string, reperes: number[], surTirer: (t: number) => void) {
  const boite = document.createElement("div")
  boite.className = "labo-reglette"
  for (const t of reperes) {
    const repere = document.createElement("i")
    repere.style.setProperty("--t", String(t))
    boite.append(repere)
  }
  const curseur = document.createElement("input")
  Object.assign(curseur, { type: "range", min: "0", max: "1", step: "0.001", value: "0" })
  curseur.setAttribute("aria-label", nom)
  curseur.addEventListener("input", () => surTirer(Number(curseur.value)))
  boite.append(curseur)
  // La scène ne doit pas prendre ce geste pour un toucher.
  for (const type of ["pointerdown", "pointermove", "pointerup"]) boite.addEventListener(type, (e) => e.stopPropagation())
  hote.append(boite)
  return {
    placer(t: number) {
      curseur.value = String(t)
    },
  }
}
