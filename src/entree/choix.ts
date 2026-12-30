/** Quelle version montrer ? On demande à chaque nouvelle visite, sauf si l'adresse ou la visite en cours répond déjà. */
const CLE = "version"

export function versionConnue(): "jun" | null {
  const adresse = new URLSearchParams(window.location.search)
  if (adresse.has("choix")) return null
  if (adresse.get("version") === "jun" || window.location.hash.length > 1) {
    retenirJun()
    return "jun"
  }
  try {
    return sessionStorage.getItem(CLE) === "jun" ? "jun" : null
  } catch {
    return null
  }
}

export function retenirJun() {
  try {
    sessionStorage.setItem(CLE, "jun")
  } catch {
    // Stockage refusé : on redemandera au prochain chargement.
  }
  const adresse = new URL(window.location.href)
  adresse.searchParams.delete("version")
  adresse.searchParams.delete("choix")
  history.replaceState(null, "", adresse.pathname + adresse.search + adresse.hash)
}
