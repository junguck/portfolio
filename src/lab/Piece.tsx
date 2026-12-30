import { Component, useEffect, useState, type ComponentType, type ReactNode } from "react"
import type { Fiche } from "./experiences"
import type { PropsExperience, Reglages } from "./outils/contrat"
import Secours from "./outils/Secours"

class Limite extends Component<{ children: ReactNode; siEchec: () => void }, { echec: boolean }> {
  state = { echec: false }
  static getDerivedStateFromError() {
    return { echec: true }
  }
  componentDidCatch(erreur: Error) {
    if (import.meta.env.DEV) console.warn("Labo :", erreur.message)
    this.props.siEchec()
  }
  render() {
    return this.state.echec ? <Secours /> : this.props.children
  }
}

type Props = {
  fiche: Fiche
  reglages: Reglages
  /** L'expérience existe en mémoire. */
  vivante: boolean
  /** Le battant doit se refermer (on change de porte). */
  fermer: boolean
  visible: boolean
  rouvrir: () => void
}

/** La pièce derrière une porte : l'expérience, la lumière, et le battant qui s'ouvre quand tout est prêt. */
export default function Piece({ fiche, reglages, vivante, fermer, visible, rouvrir }: Props) {
  const [Contenu, setContenu] = useState<ComponentType<PropsExperience> | null>(null)
  const [prete, setPrete] = useState(false)
  const [echec, setEchec] = useState(false)

  useEffect(() => {
    if (!vivante) return
    let annule = false
    fiche
      .charger()
      .then((module) => !annule && setContenu(() => module.default))
      .catch((erreur: unknown) => {
        if (import.meta.env.DEV) console.warn("Labo :", erreur)
        if (!annule) setEchec(true)
      })
    return () => {
      annule = true
      setContenu(null)
      setPrete(false)
      setEchec(false)
    }
  }, [vivante, fiche])

  const etat = !vivante || fermer ? "fermee" : prete || echec ? "ouverte" : "entrouverte"
  const pret = () => setPrete(true)

  return (
    <div className="labo-piece" data-etat={etat}>
      <div className="labo-arche">
        {vivante && echec && <Secours />}
        {vivante && Contenu && !echec && (
          <Limite siEchec={pret}>
            <Contenu {...reglages} actif={visible && !fermer} pret={pret} />
          </Limite>
        )}
        <div className="labo-lueur" aria-hidden="true" />
        <div className="labo-battant" aria-hidden="true" onClick={rouvrir}>
          <span className="labo-poignee" />
        </div>
      </div>
    </div>
  )
}
