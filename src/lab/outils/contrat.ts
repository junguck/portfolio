/** Ce que reçoit chaque expérience du labo. */
export type Reglages = {
  /** Mouvement réduit, économie de données ou pas de WebGL2 : une image calme, sans animation. */
  calme: boolean
  /** Téléphone ou machine modeste : moins de pixels, moins d'éléments. */
  leger: boolean
  nuit: boolean
}

export type PropsExperience = Reglages & {
  /** Faux quand la scène est hors de l'écran : plus rien ne tourne. */
  actif: boolean
  /** À appeler quand la première image est prête : la porte s'ouvre. */
  pret: () => void
}

/** Une expérience qui dessine elle-même dans un élément vide. */
export type Experience = {
  reprendre(): void
  suspendre(): void
  redimensionner?(largeur: number, hauteur: number): void
  eclairer?(nuit: boolean): void
  detruire(): void
}

export type Monter<E extends Experience = Experience> = (hote: HTMLDivElement, reglages: Reglages) => E | Promise<E>
