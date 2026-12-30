import { createRoot } from "react-dom/client"
import "../src/styles/base.css"
import "../src/passage/passage.css"
import Chargement from "../src/accueil/Chargement"
import { demarrerDefilement } from "../src/lib/defilement"
import Passage from "../src/passage/Passage"

demarrerDefilement()
if (location.search.includes("nuit")) document.documentElement.dataset.lumiere = "nuit"
createRoot(document.getElementById("root")!).render(
  <>
    <Chargement />
    <Passage tier={location.search.includes("low") ? "low" : "high"} onProjet={(id) => console.log(id)} />
    <div className="volet" id="volet" aria-hidden="true" />
    <div style={{ height: "100vh" }} />
  </>,
)
