// Développement seulement : /dev/monde.html?w=essenza&p=0.35&t=high&texte=1
// &auto=12 fait défiler tout le monde en 12 s. window.__p(0.5) change la position.
import { useEffect, useRef, useState } from "react"
import { createRoot } from "react-dom/client"
import "../src/styles/base.css"
import type { MondeId } from "../src/data/projets"
import MondeSeul from "../src/worlds/MondeSeul"
import TexteMonde from "../src/worlds/TexteMonde"

const q = new URLSearchParams(location.search)
const id = (q.get("w") ?? "essenza") as MondeId
const tier = q.get("t") === "low" ? "low" : "high"
const auto = Number(q.get("auto") ?? 0)

function Page() {
  const cible = useRef(Number(q.get("p") ?? 0.3))
  const [valeur, setValeur] = useState(cible.current)
  useEffect(() => {
    const poser = (v: number) => {
      cible.current = v
      setValeur(v)
    }
    ;(window as unknown as { __p: (v: number) => void }).__p = poser
    if (!auto) return
    const debut = performance.now()
    const minuterie = setInterval(() => {
      const t = ((performance.now() - debut) / 1000 / auto) % 1
      poser(-0.34 + t * 1.34)
    }, 16)
    return () => clearInterval(minuterie)
  }, [])
  return (
    <div style={{ position: "relative", height: "100%" }}>
      <div style={{ position: "absolute", inset: 0 }}>
        <MondeSeul id={id} cible={cible} tier={tier} />
      </div>
      {q.get("texte") !== "0" && <TexteMonde id={id} ouvert={valeur > 0.04 && valeur < 0.6} />}
      {q.get("ui") !== "0" && (
        <input
          type="range"
          aria-label="Position"
          min={-0.34}
          max={1}
          step={0.001}
          value={valeur}
          onChange={(e) => {
            cible.current = Number(e.target.value)
            setValeur(cible.current)
          }}
          style={{ position: "absolute", left: "30%", width: "40%", top: 12, zIndex: 9 }}
        />
      )}
    </div>
  )
}

createRoot(document.getElementById("root")!).render(<Page />)
