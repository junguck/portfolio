import type { ComponentType } from "react"
import type { PropsExperience } from "./outils/contrat"

export type Fiche = {
  id: string
  nom: string
  /** Ce qui est écrit sur la porte. */
  outil: string
  phrase: string
  /** Comment y toucher. */
  geste: string
  /** La bibliothèque, en toutes lettres. */
  credit: string
  charger: () => Promise<{ default: ComponentType<PropsExperience> }>
}

export const experiences: Fiche[] = [
  {
    id: "couloir",
    nom: "Couloir",
    outil: "WebGL",
    phrase: "Des arches à l'infini, calculées pixel par pixel.",
    geste: "Déplacez le soleil. Gardez appuyé pour courir.",
    credit: "Un shader WebGL 2 écrit à la main, sans bibliothèque",
    charger: () => import("./couloir"),
  },
  {
    id: "etoffe",
    nom: "Étoffe",
    outil: "p5.js",
    phrase: "Un métier qui invente des motifs d'après le ndop et le toghu, les étoffes des Grassfields du Cameroun.",
    geste: "Touchez l'étoffe : une autre se tisse à partir de votre doigt.",
    credit: "p5.js",
    charger: () => import("./etoffe"),
  },
  {
    id: "grains",
    nom: "Grains",
    outil: "PixiJS",
    phrase: "Une porte qui ne tient debout que par ses grains de lumière.",
    geste: "Passez la main pour les disperser. Touchez pour changer de figure.",
    credit: "PixiJS",
    charger: () => import("./grains"),
  },
  {
    id: "flaque",
    nom: "Flaque",
    outil: "OGL",
    phrase: "Une porte allumée se reflète dans l'eau.",
    geste: "Effleurez la surface : le reflet se brise, puis revient.",
    credit: "OGL",
    charger: () => import("./flaque"),
  },
  {
    id: "horloge",
    nom: "Horloge",
    outil: "Anime.js",
    phrase: "L'heure de Yaoundé, écrite par des portes qui s'ouvrent.",
    geste: "Touchez une porte, toutes les autres suivent.",
    credit: "Anime.js",
    charger: () => import("./horloge"),
  },
  {
    id: "passage",
    nom: "Passage",
    outil: "Lottie",
    phrase: "La porte s'ouvre, quelqu'un passe, elle se referme.",
    geste: "Glissez de gauche à droite pour avancer dans le temps.",
    credit: "Lottie, avec une animation écrite à la main, sans After Effects",
    charger: () => import("./passage"),
  },
  {
    id: "dominos",
    nom: "Dominos",
    outil: "Theatre.js",
    phrase: "Une chute réglée sur une ligne de temps.",
    geste: "Tirez la ligne : ils tombent, puis ils se relèvent.",
    credit: "Theatre.js",
    charger: () => import("./dominos"),
  },
  {
    id: "mobile",
    nom: "Mobile",
    outil: "Babylon.js",
    phrase: "Des arches suspendues, en équilibre.",
    geste: "Poussez-les du doigt, tout le reste suit.",
    credit: "Babylon.js",
    charger: () => import("./mobile"),
  },
  {
    id: "lettres",
    nom: "Lettres",
    outil: "Motion",
    phrase: "Mon nom, en douze blocs.",
    geste: "Attrapez-les, lancez-les, empilez-les. Puis rangez tout d'un coup.",
    credit: "Motion",
    charger: () => import("./lettres"),
  },
]
