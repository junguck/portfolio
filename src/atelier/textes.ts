export type Affiche = { id: string; titre: string; phrase: string; serie: "Essenza" | "Shun" }

const essenza = (id: string, titre: string, phrase: string): Affiche => ({ id: `essenza-${id}`, titre, phrase, serie: "Essenza" })
const shun = (id: string, titre: string, phrase: string): Affiche => ({ id: `shun-${id}`, titre, phrase, serie: "Shun" })

export const affiches: Affiche[] = [
  essenza("14h02", "14 h 02", "Saint-Valentin. L'heure se lit aussi 14/02, et le flacon devient une horloge."),
  essenza("20h27", "20 h 27", "Nouvel An. Le flacon s'ouvre sur 2027 comme une bouteille de champagne."),
  essenza("06h45", "06 h 45", "Un parfum vert et vif : le seul réveil qu'on ne repousse pas."),
  essenza("23h59", "23 h 59", "L'ambre du soir. Le flacon se renverse, une minute avant minuit."),
  essenza("rome", "Rome se parfumait déjà", "Le flacon est en verre de la Rome antique. La photo vient du Met, en accès libre."),
  essenza("abstrait", "2027, abstrait", "Quatre chiffres en rubans de couleur, un flacon posé au pied du 7."),
  essenza("liberte", "La Nouvelle Liberté", "La statue de Joseph-Francis Sumégné, à Douala. Certaines présences ne s'oublient pas."),
  essenza("polytech", "On livre à Polytech", "Le parfum arrive en main propre, là où sont les étudiants."),
  essenza("promesse", "La promesse", "Si la commande n'est pas livrée dans les temps, deux parfums sont offerts."),
  essenza("premier", "Premier à rendre sa copie", "Le texte suit celui qui sort et dessine son sillage."),
  essenza("amphi", "L'amphi", "Le slogan est écrit à la craie, sur le tableau."),
  essenza("couloir", "Le couloir", "Les mots suivent la fuite du couloir jusqu'à la porte du fond."),
  essenza("releve", "Le relevé de notes", "Sommeil : 04/20. Sillage : 20/20."),
  essenza("copie", "La copie corrigée", "02/20 au devoir, et la seule question du correcteur : « Mais c'est quoi, ton parfum ? »"),
  shun("plus-tard", "Plus tard n'est pas une date", "Des blocs noirs forment un cadran. Au centre, la porte de Shun."),
  shun("pas-que-des-sites", "On ne fait pas que des sites", "Les lettres de Shun se dressent comme des immeubles."),
  shun("un-message", "Un message", "La porte de Shun s'ouvre dans une bulle de discussion."),
  shun("cest-ouvert", "2027. C'est ouvert", "Les vœux de l'entreprise : la porte s'entrouvre sur la nouvelle année."),
  shun("bonne-annee", "Bonne année", "2027 bâti avec les blocs du logo. Le zéro est une porte."),
  shun("ouvrez-en-ligne", "Ouvrez en ligne", "Un site, un téléphone et un logiciel, percés de la même porte."),
]

export type Personnage = {
  cle: "maya" | "kevin" | "papa" | "maman" | "voleur" | "duo"
  planche: string
  nom: string
  phrase: string
  /** Couleur de la pièce derrière la porte. */
  couleur: string
  expressions: string[]
}

export const personnages: Personnage[] = [
  { cle: "maya", planche: "perso-maya", nom: "Maya", couleur: "#F59A1B", phrase: "Dix ans, curieuse et courageuse. Son père cultive le manioc. C'est elle qui lance l'enquête.", expressions: ["Sourire malicieux", "Surprise", "Concentration", "Inquiétude", "Rire"] },
  { cle: "kevin", planche: "perso-kevin", nom: "Kevin", couleur: "#2BA6C9", phrase: "Onze ans, plein d'humour. Sa mère cultive l'arachide. Il mène l'enquête avec Maya.", expressions: ["Sourire fier", "Étonnement", "Rire", "Peur comique", "Détermination"] },
  { cle: "papa", planche: "perso-papa-maya", nom: "Le père de Maya", couleur: "#8DB33A", phrase: "Producteur de manioc. Il suit ses champs une tablette à la main.", expressions: ["Sourire satisfait", "Concentration", "Autorité", "Étonnement", "Colère modérée"] },
  { cle: "maman", planche: "perso-maman-kevin", nom: "La mère de Kevin", couleur: "#E8663C", phrase: "Productrice d'arachides. Elle surveille ses récoltes avec une tablette et un drone.", expressions: ["Sourire", "Concentration", "Surprise", "Colère", "Rire"] },
  { cle: "voleur", planche: "perso-voleur", nom: "Le voleur", couleur: "#3E6FA8", phrase: "Rusé, mais maladroit. Il finit par reconnaître sa faute et devient un vendeur honnête.", expressions: ["Ruse", "Rire", "Panique", "Inquiétude", "Doute", "Regret"] },
  { cle: "duo", planche: "perso-manioc-arachide", nom: "Manioc et Arachide", couleur: "#D8392B", phrase: "Le visionnaire et la malicieuse. Les deux comiques de la dernière scène.", expressions: ["Manioc rit", "Manioc fait un clin d'œil", "Manioc crie", "Arachide sourit", "Arachide rit", "Arachide panique"] },
]

/** Bâtiments modélisés, sous le nom de leur fichier Blender. */
export const batiments = [
  { id: "bp1", nom: "BP1", angle: 0.85 },
  { id: "bt6", nom: "BT6", angle: 0.5 },
  { id: "bt4", nom: "BT4", angle: 0.42 },
  { id: "bt2", nom: "BT2", angle: 0.65 },
  { id: "bt1", nom: "BT1", angle: 1.15 },
  { id: "bt5", nom: "BT5", angle: 1.2 },
  { id: "amphi", nom: "Amphi 100", angle: -1.05 },
] as const
export type Batiment = (typeof batiments)[number]
