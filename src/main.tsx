import { StrictMode, Suspense, lazy, useState } from "react"
import { createRoot } from "react-dom/client"
import "./styles/base.css"
import Entree from "./entree/Entree"
import { versionConnue } from "./entree/choix"

const charger = () => import("./App")
const App = lazy(charger)
const deja = versionConnue() === "jun"

function Racine() {
  const [jun, setJun] = useState(deja)
  if (!jun) return <Entree preparer={() => void charger()} onJun={() => setJun(true)} />
  return (
    <Suspense fallback={<div style={{ height: "100svh", background: deja ? undefined : "#ff5114" }} />}>
      <App />
    </Suspense>
  )
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Racine />
  </StrictMode>,
)
