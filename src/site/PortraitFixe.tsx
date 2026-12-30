import type { PointerEvent } from "react"
import Picture from "../ui/Picture"

const suivre = (e: PointerEvent<HTMLDivElement>) => {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`)
  e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`)
}

/** La silhouette blanche dans l'arche ; le pointeur ou le doigt découvre la photo. */
export default function PortraitFixe() {
  return (
    <div className="fixe-porte" onPointerMove={suivre} onPointerDown={suivre}>
      <div className="fixe-silhouette">
        <Picture id="portrait-silhouette" alt="Silhouette de Bryan JUN GUCK" sizes="(min-width: 768px) 36vw, 80vw" eager className="fixe-image" />
      </div>
      <div className="fixe-photo">
        <Picture id="portrait-gilet" alt="Bryan JUN GUCK en gilet et cravate" sizes="(min-width: 768px) 36vw, 80vw" eager className="fixe-image" />
      </div>
    </div>
  )
}
