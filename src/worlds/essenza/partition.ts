/**
 * La partition du monde : tout ce que `progress` décide, sans horloge ni aléa.
 *
 *  −0,34 → 0,06   06:45, le flacon au centre, puis il glisse vers son côté
 *   0,11 → 0,24   les aiguilles repeignent le mur, 14:02
 *   0,32 → 0,45   20:27, le bouchon saute, la gerbe part
 *   0,58 → 0,66   minuit : retour au centre, les aiguilles se superposent
 *   0,66 → 0,82   la fente s'allume, le flacon et le mur s'ouvrent comme deux battants
 */
const TOUR = Math.PI * 2

export const borne = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const rampe = (x: number, a: number, b: number) => borne((x - a) / (b - a))
export const doux = (t: number) => t * t * (3 - 2 * t)
export const souple = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
export const passe = (x: number, a: number, b: number) => doux(rampe(x, a, b))
export const melange = (a: number, b: number, t: number) => a + (b - a) * t

/** Passages d'une heure à la suivante. */
const PASSAGES = [
  [0.11, 0.24],
  [0.32, 0.45],
  [0.582, 0.66],
] as const

/** Angles cumulés aux quatre heures, en tours (sens horaire depuis midi). */
const MINUTES = [0.75, 2 + 2 / 60, 3 + 27 / 60, 5]
const HEURES = [6.75 / 12, (14 + 2 / 60) / 12, (20 + 27 / 60) / 12, 2]
/** Inclinaison du flacon (sens trigonométrique), comme sur les affiches. Le dernier passage fait un tour complet. */
const ROULIS = [0.24, -0.37, 0.1, TOUR]

export type Etat = {
  /** Heure de départ, heure d'arrivée et avancement entre les deux */
  a: number
  b: number
  t: number
  /** Angle balayé par la couleur nouvelle, 0 → 2π, et bord fixe du balayage (angle horaire, repère du cadran) */
  balaye: number
  bordFixe: number
  minute: number
  heure: number
  /** Position du ruban de chiffres, en blocs */
  ruban: number
  roulis: number
  lacet: number
  tangage: number
  /** 0 au centre, 1 à sa place à côté du texte */
  cote: number
  /** Recul de la caméra (1 = cadrage de base) et décalage vertical, en part de la hauteur */
  recul: number
  baisse: number
  bouchon: number
  gerbe: number
  braise: number
  fente: number
  ouverture: number
}

export const creerEtat = (): Etat => ({
  a: 0,
  b: 0,
  t: 0,
  balaye: 0,
  bordFixe: 0,
  minute: 0,
  heure: 0,
  ruban: 0,
  roulis: 0,
  lacet: 0,
  tangage: 0,
  cote: 0,
  recul: 1,
  baisse: 0,
  bouchon: 0,
  gerbe: 0,
  braise: 0,
  fente: 0,
  ouverture: 0,
})

export function lirePartition(p: number, e: Etat) {
  let i = 0
  while (i < 2 && p > PASSAGES[i][1]) i++
  const [debut, fin] = PASSAGES[i]
  const brut = rampe(p, debut, fin)
  const t = souple(brut)
  e.a = i
  e.b = i + 1
  e.t = t

  e.minute = melange(MINUTES[i], MINUTES[i + 1], t)
  e.heure = melange(HEURES[i], HEURES[i + 1], t)
  e.bordFixe = (MINUTES[i + 1] % 1) * TOUR
  e.balaye = borne(1 - (MINUTES[i + 1] - e.minute)) * TOUR
  e.ruban = i + t

  // Le tour complet de minuit se cale sur la course vers le centre.
  e.roulis = melange(ROULIS[i], ROULIS[i + 1], i === 2 ? doux(rampe(p, debut, fin - 0.004)) : t)
  e.roulis += (1 - passe(p, -0.34, 0.02)) * 0.5

  // Entre deux passages, le flacon continue de tourner un peu : jamais de temps mort.
  const vivant = 1 - passe(p, 0.56, 0.64)
  e.lacet =
    vivant *
    (melange(-0.2, 0.16, passe(p, -0.1, 0.24)) + melange(0, -0.4, passe(p, 0.24, 0.46)) + (p - 0.3) * 0.16)
  e.tangage = vivant * (0.05 + 0.05 * Math.sin(p * 9))

  e.cote = passe(p, -0.08, 0.055) * (1 - passe(p, 0.582, 0.652))
  const or = passe(p, 0.36, 0.44) * (1 - passe(p, 0.585, 0.64))
  e.recul =
    1 +
    0.16 * (1 - passe(p, -0.34, 0.02)) -
    0.05 * Math.sin(rampe(p, 0.02, 0.36) * Math.PI) +
    0.05 * or -
    0.04 * passe(p, 0.6, 0.68)
  e.baisse = 0.085 * or

  e.bouchon = passe(p, 0.418, 0.462) * (1 - passe(p, 0.586, 0.632))
  e.gerbe = passe(p, 0.425, 0.452) * (1 - 0.25 * passe(p, 0.47, 0.53)) * (1 - passe(p, 0.56, 0.6))

  e.braise = passe(p, 0.638, 0.668)
  e.fente = passe(p, 0.654, 0.69)
  e.ouverture = rampe(p, 0.675, 0.83)
}
