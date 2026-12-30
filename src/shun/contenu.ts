import { projet, shun, type Lien } from "../data/projets"

export { shun }

/** Lien WhatsApp avec un message déjà écrit. */
export const lienWhatsApp = (message: string) => `${shun.whatsapp}?text=${encodeURIComponent(message)}`
export const BONJOUR = "Bonjour Shun, j'ai un projet : "

export type Realisation = {
  id: string
  nom: string
  /** Ce que c'est, en deux mots : la page montre qu'on ne fait pas que des sites. */
  genre: string
  accroche: string
  etat: string
  detail: string
  techno: string[]
  liens: Lien[]
  /** Images possibles, de la meilleure à la solution de repli. */
  images: string[]
  fond: string
  lumiere: string
}

type Choix = Pick<Realisation, "genre" | "etat" | "detail" | "images"> & { accroche?: string }

const realiser = (id: string, choix: Choix): Realisation => {
  const p = projet(id)
  return {
    id,
    nom: p.nom,
    accroche: choix.accroche ?? p.accroche,
    genre: choix.genre,
    etat: choix.etat,
    detail: choix.detail,
    techno: p.techno,
    liens: p.liens.filter((l) => l.type === "site"),
    images: [`app-${id}`, p.couverture, ...choix.images],
    fond: p.porte.fond,
    lumiere: p.porte.lumiere,
  }
}

/** Les réalisations de l'entreprise. Les faits viennent de src/data/projets.ts, mis au tutoiement. */
export const REALISATIONS: Realisation[] = [
  realiser("essenza", {
    genre: "Une boutique en ligne",
    etat: "En ligne",
    detail: "Le client écrit au vendeur en temps réel, paie en FCFA par Mobile Money et récupère son flacon en main propre.",
    images: ["essenza-20h27"],
  }),
  realiser("libert", {
    genre: "Une librairie à la demande",
    accroche: "Demande un livre. On l’imprime ou on le fait venir.",
    etat: "En développement",
    detail: "Tu colles un titre, un lien ou un ISBN. Les classiques libres de droits se lisent gratuitement en ligne.",
    images: ["cap-libert-mobile", "cap-libert-accueil", "shun-ouvrez-en-ligne"],
  }),
  realiser("jball", {
    genre: "Un jeu",
    etat: "En ligne, version 0.9.1",
    detail: "Le même billard tourne sur Android, dans le navigateur, sur Windows et sur Linux. Un serveur arbitre les parties en ligne et tient le classement.",
    images: ["cap-jball-jeu", "cap-jball-accueil", "shun-pas-que-des-sites"],
  }),
]

export type Service = { nom: string; texte: string; exemple: string; image: string; fond: string; encre: string }

/** Ce que l'entreprise construit, avec un vrai exemple quand il est public. */
export const SERVICES: Service[] = [
  { nom: "Des sites", texte: "Une vitrine, un catalogue, une boutique. Tes clients commandent et paient en FCFA, par Mobile Money.", exemple: "Essenza, boutique de parfums", image: "app-essenza", fond: "#e9b400", encre: "#111" },
  { nom: "Des applis", texte: "Elles s’installent sur le téléphone, préviennent tes clients et restent simples à utiliser.", exemple: "Libert, librairie à la demande", image: "app-libert", fond: "#ff5114", encre: "#111" },
  { nom: "Des logiciels", texte: "Android, navigateur, Windows, Linux : le même produit, partout où se trouvent tes utilisateurs.", exemple: "Jball-poll, billard en ligne", image: "app-jball", fond: "#0f6b4f", encre: "#fffaf5" },
  { nom: "Des outils de gestion", texte: "Fini les fichiers éparpillés. Ton équipe suit tout au même endroit.", exemple: "Le tien, à construire ensemble", image: "shun-outil", fond: "#111", encre: "#fffaf5" },
]

export const ETAPES = [
  { nom: "Tu nous écris", texte: "Une idée, un croquis, un problème qui te fait perdre du temps. Un message suffit." },
  { nom: "On met tout à plat", texte: "On te pose des questions, puis on te dit ce qu’on construirait, et pourquoi." },
  { nom: "On construit, tu essaies", texte: "Tu ouvres le projet sur ton téléphone pendant qu’il avance. Tes remarques passent avant la suite." },
  { nom: "On ouvre", texte: "Le projet est en ligne, à ton nom, prêt pour tes clients." },
]

export const QUESTIONS = [
  { q: "Combien ça coûte ?", r: "Ça dépend de ce qu’il te faut. Écris-nous : on en parle avant de commencer, pas après." },
  { q: "Mon idée n’est pas encore claire.", r: "C’est normal. On la met à plat avec toi, même si la réponse n’est pas un site." },
  { q: "Comment mes clients vont payer ?", r: "En FCFA, par Mobile Money. C’est déjà ce que fait la boutique Essenza." },
  { q: "Ça marchera sur téléphone ?", r: "Oui, et d’abord là. Essenza et Libert s’installent sur l’écran d’accueil comme des applis." },
]

export const lienCourriel = (message: string) =>
  `mailto:${shun.email}?subject=${encodeURIComponent("Un projet pour Shun")}&body=${encodeURIComponent(message.replace(/\n/g, "\r\n"))}`

/** Assemble le message du formulaire, même incomplet. */
export function composerMessage({ nom, besoin, idee }: { nom: string; besoin: string; idee: string }) {
  const phrases = [nom.trim() ? `Bonjour Shun, je suis ${nom.trim()}.` : "Bonjour Shun."]
  if (besoin) phrases.push(besoin === "Je ne sais pas encore" ? "J'ai un projet, mais je ne sais pas encore quelle forme lui donner." : `Il me faut ${besoin.toLowerCase()}.`)
  phrases.push(idee.trim() || (besoin ? "On peut en parler ?" : "J'ai un projet, on peut en parler ?"))
  return phrases.join("\n")
}

export type Affiche = {
  id: string
  titre: string
  description: string
  /** Moment de la page où l'affiche est vivante (scène:progression). */
  vers?: string
}

export const AFFICHES: Affiche[] = [
  { id: "shun-cest-ouvert", titre: "2027. C’est ouvert.", description: "Un bloc noir, une porte en arche entrouverte, une lumière orange qui coule sur le sol.", vers: "ouvert:0" },
  { id: "shun-pas-que-des-sites", titre: "On ne fait pas que des sites.", description: "Le mot shun en lettres noires monumentales, vu d’en bas sur un fond orange.", vers: "lettres:0.26" },
  { id: "shun-plus-tard", titre: "Plus tard n’est pas une date.", description: "Un cadran de douze blocs noirs, avec une petite porte lumineuse au centre.", vers: "cadran:0.36" },
  { id: "shun-un-message", titre: "Ton projet commence par un message.", description: "Une bulle de message blanche percée d’une porte orange.", vers: "bulle:0" },
  { id: "shun-ouvrez-en-ligne", titre: "En 2027, ouvrez en ligne.", description: "Une fenêtre de navigateur, un téléphone et un bloc, tous percés d’une arche, sur fond orange." },
  { id: "shun-bonne-annee", titre: "Bonne année.", description: "Le nombre 2027 en blocs noirs ; le zéro est une porte orange." },
]

export const CAMPAGNE_ESSENZA: Affiche[] = [
  { id: "essenza-06h45", titre: "06 h 45", description: "Affiche Essenza vert clair : un flacon rond qui sert de cadran et indique 6 h 45." },
  { id: "essenza-14h02", titre: "14 h 02", description: "Affiche Essenza rose : un flacon rond qui sert de cadran et indique 14 h 02." },
  { id: "essenza-20h27", titre: "Il est 20:27.", description: "Affiche Essenza jaune : un flacon-horloge et des étincelles pour le Nouvel An." },
  { id: "essenza-23h59", titre: "23 h 59", description: "Affiche Essenza ambrée : un flacon-horloge qui indique 23 h 59." },
  { id: "essenza-rome", titre: "Rome se parfumait déjà.", description: "Affiche Essenza : un flacon antique en verre bleu." },
]
