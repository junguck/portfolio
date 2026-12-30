/**
 * Les douze voix. Chacune a sa couleur, sa hauteur et son débit.
 * Ordre : de haut en bas dans l'étoffe. Le fil d'or, seul à l'arrivée, est au centre.
 */
export type Langue = {
  nom: string
  couleur: string
  /** Oscillations par unité : aigu = ondes serrées */
  hauteur: number
  /** Syllabes par phrase, silences, vivacité : nourrit l'enveloppe de parole */
  debit: number
}

export const langues: Langue[] = [
  { nom: "duala", couleur: "#3E66CC", hauteur: 0.92, debit: 1.05 },
  { nom: "ewondo", couleur: "#F3EBD8", hauteur: 1.18, debit: 0.9 },
  { nom: "basaa", couleur: "#0FA382", hauteur: 0.78, debit: 1.2 },
  { nom: "bulu", couleur: "#E0442A", hauteur: 1.05, debit: 0.8 },
  { nom: "medumba", couleur: "#8FC1F2", hauteur: 0.86, debit: 1.1 },
  { nom: "ghomala", couleur: "#F0C45B", hauteur: 0.7, debit: 1 },
  { nom: "fulfulde", couleur: "#BFEBD6", hauteur: 1.24, debit: 1.25 },
  { nom: "haoussa", couleur: "#F07C22", hauteur: 0.82, debit: 0.95 },
  { nom: "yemba", couleur: "#3158B4", hauteur: 0.98, debit: 1.15 },
  { nom: "pidgin", couleur: "#E8A800", hauteur: 1.12, debit: 1.3 },
  { nom: "français", couleur: "#F6F5EE", hauteur: 0.9, debit: 1.1 },
  { nom: "anglais", couleur: "#C4332B", hauteur: 0.75, debit: 0.92 },
]

/** Rang du fil d'or. */
export const PREMIERE = 5

/** Points échantillonnés par voix. Puissance de deux : la texture se répète. */
export const LONGUEUR_VOIX = 512

export function hasard(graine: number) {
  let a = graine >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const borne = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/**
 * Enveloppe de parole d'une langue, bouclée : des mots de deux à cinq syllabes, attaque vive,
 * chute plus lente, un silence entre les mots. R : force de la voix. G : attaque (consonne).
 */
export function enveloppe(rang: number) {
  const { debit } = langues[rang]
  const tirage = hasard(977 + rang * 131)
  const force = new Float32Array(LONGUEUR_VOIX)
  const attaque = new Float32Array(LONGUEUR_VOIX)
  const pas = 26 / debit
  let x = 6 + tirage() * 10
  while (x < LONGUEUR_VOIX - pas * 0.6) {
    const syllabes = 2 + Math.floor(tirage() * 3.6)
    const accent = Math.floor(tirage() * syllabes)
    for (let s = 0; s < syllabes; s++) {
      const duree = pas * (0.78 + tirage() * 0.62) * (s === syllabes - 1 ? 1.35 : 1)
      const volume = (s === accent ? 1 : 0.45 + tirage() * 0.38) * (1 - (0.22 * s) / syllabes)
      for (let i = 0; i < duree * 1.6; i++) {
        const k = i / duree
        const montee = borne(k / 0.22, 0, 1)
        const chute = Math.exp(-Math.max(0, k - 0.3) * 3.1)
        const v = volume * montee * montee * (3 - 2 * montee) * chute
        const j = Math.floor(x + i) % LONGUEUR_VOIX
        force[j] = Math.max(force[j], v)
        if (k < 0.34) attaque[j] = Math.max(attaque[j], volume * Math.sin((k / 0.34) * Math.PI))
      }
      x += duree
      if (x >= LONGUEUR_VOIX - 6) break
    }
    x += pas * (0.7 + tirage() * 1.1)
  }
  return { force, attaque }
}
