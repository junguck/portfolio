import { useSyncExternalStore } from "react"

const abonner = (prevenir: () => void) => {
  const observateur = new MutationObserver(prevenir)
  observateur.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lumiere"] })
  return () => observateur.disconnect()
}

/** Vrai quand le studio est plongé dans la nuit (`html[data-lumiere="nuit"]`). */
export const useNuit = () =>
  useSyncExternalStore(abonner, () => document.documentElement.dataset.lumiere === "nuit", () => false)
