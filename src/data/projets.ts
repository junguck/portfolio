/**
 * Tous les projets. Règle : rien d'inventé. Un dépôt privé est annoncé comme privé,
 * un prototype comme un prototype, un travail d'équipe comme un travail d'équipe.
 */
export type Famille = "web" | "ia" | "jeu" | "3d" | "systeme"

export const familles: { id: Famille; nom: string }[] = [
  { id: "web", nom: "Sites et applications" },
  { id: "ia", nom: "IA et données" },
  { id: "jeu", nom: "Jeux" },
  { id: "3d", nom: "3D et animation" },
  { id: "systeme", nom: "Système et objets" },
]

export type Lien = { nom: string; href: string; type: "site" | "github" }

export type Projet = {
  id: string
  nom: string
  accroche: string
  texte: string[]
  cadre: string
  annee: string
  etat: string
  familles: Famille[]
  techno: string[]
  liens: Lien[]
  /** Identifiant dans src/data/media.json */
  couverture: string
  /** L'aperçu de la porte est dessiné, faute de capture publiable */
  maquette?: boolean
  captures?: { id: string; legende: string }[]
  /** Projet confidentiel : la porte ne s'ouvre pas, et rien de ce qu'il y a derrière n'est publié */
  verrou?: boolean
  /** Couleur de la porte, encre lisible dessus, lumière derrière */
  porte: { fond: string; encre: string; lumiere: string }
}

const gh = (nom: string) => `https://github.com/junguck/${nom}`

export const projets: Projet[] = [
  {
    id: "essenza",
    nom: "Essenza by Shun",
    accroche: "Choisir son parfum, parler au vendeur, recevoir le flacon en main propre.",
    texte: [
      "Une boutique de parfums en ligne pour le Cameroun. Le client parcourt le catalogue, écrit à Shun dans une messagerie en temps réel, paie en FCFA par Mobile Money et récupère son flacon en main propre.",
      "Le site s'installe comme une application, prévient quand un parfum revient en stock et se gère depuis une administration protégée par double authentification. La campagne d'affiches, où le flacon devient une horloge, accompagne le lancement.",
    ],
    cadre: "Pour Shun",
    annee: "2026",
    etat: "En ligne",
    familles: ["web"],
    techno: ["Next.js 16", "TypeScript", "Tailwind 4", "Supabase", "GSAP", "WebGL", "SasPay"],
    liens: [{ nom: "Ouvrir la boutique", href: "https://essenza.shunandco.duckdns.org", type: "site" }],
    couverture: "cover-essenza",
    captures: [
      { id: "cap-essenza-accueil", legende: "La vitrine : un parfum mis en avant, puis le catalogue" },
      { id: "cap-essenza-mobile", legende: "La même boutique, installée sur le téléphone" },
    ],
    porte: { fond: "#E9B400", encre: "#1B1207", lumiere: "#FFE68A" },
  },
  {
    id: "libert",
    nom: "Libert",
    accroche: "Demandez un livre. On l'imprime ou on le fait venir.",
    texte: [
      "Une librairie à la demande pour le Cameroun. On colle un titre, un lien ou un ISBN : si les droits le permettent, le livre est imprimé ; sinon, l'original est commandé.",
      "Les classiques libres de droits se lisent gratuitement en ligne. Le site affiche des prix en FCFA, prend le paiement Mobile Money et s'installe sur le téléphone. Il est encore en développement, donc pas de lien public pour l'instant.",
    ],
    cadre: "Pour Shun",
    annee: "2026",
    etat: "En développement",
    familles: ["web"],
    techno: ["Next.js 16", "TypeScript", "Supabase", "SasPay", "Vitest", "PWA"],
    liens: [],
    couverture: "cover-libert",
    captures: [
      { id: "cap-libert-accueil", legende: "L'accueil : le livre du jour et la demande par titre ou ISBN" },
      { id: "cap-libert-mobile", legende: "Sur téléphone" },
    ],
    porte: { fond: "#1D33D1", encre: "#FFFFFF", lumiere: "#F2849F" },
  },
  {
    id: "jball",
    nom: "Jball-poll",
    accroche: "Un billard complet, à deux sur le même téléphone ou en ligne.",
    texte: [
      "8-ball, 9 Ball, Trickshot et entraînement libre. En ligne, un serveur Java arbitre les parties et tient le classement.",
      "Le même jeu tourne sur Android, dans le navigateur, sur Windows et sur Linux. La version 0.9.1 se télécharge ou se joue directement en ligne.",
    ],
    cadre: "Pour Shun",
    annee: "2026",
    etat: "Version 0.9.1",
    familles: ["jeu"],
    techno: ["Java", "Spring Boot", "Android", "Web"],
    liens: [
      { nom: "Jouer dans le navigateur", href: "https://junguck.github.io/jball-poll-telechargements/jouer/", type: "site" },
      { nom: "Télécharger", href: "https://junguck.github.io/jball-poll-telechargements/", type: "site" },
      { nom: "Page sur GitHub", href: gh("jball-poll-telechargements"), type: "github" },
    ],
    couverture: "cover-jball",
    captures: [
      { id: "cap-jball-jeu", legende: "Une partie en cours" },
      { id: "cap-jball-accueil", legende: "L'écran d'accueil et ses quatre modes" },
    ],
    porte: { fond: "#0F6B4F", encre: "#FFFFFF", lumiere: "#E8B64A" },
  },
  {
    id: "nkaplingua",
    nom: "NkapLingua",
    accroche: "Parler à sa banque dans sa langue.",
    texte: [
      "Une couche linguistique placée entre le client et la banque. Elle comprend la demande et la transmet au système bancaire, par USSD, SMS, appel vocal, application, site web ou guichet automatique.",
      "Douze langues : duala, ewondo, basaa, ghomala, medumba, fulfulde, haoussa, bulu, pidgin, yemba, français et anglais. Projet mené à trois pour le SAFINUM Innovate Challenge 2026.",
    ],
    cadre: "Équipe de trois",
    annee: "2026",
    etat: "Prototype de concours",
    familles: ["ia", "web"],
    techno: ["TypeScript", "Fastify", "MongoDB", "Redis", "Next.js", "PyTorch"],
    liens: [{ nom: "Voir le code", href: gh("nkaplingua"), type: "github" }],
    couverture: "cover-nkaplingua",
    captures: [
      { id: "cap-nkaplingua", legende: "La console de test : le menu USSD" },
    ],
    porte: { fond: "#007C68", encre: "#FFFFFF", lumiere: "#F0C45B" },
  },
  {
    id: "conexa",
    nom: "Conexa",
    accroche: "La vie du campus dans une seule application.",
    texte: [
      "Football, rencontres, talents, services entre étudiants et offres de partenaires : Conexa réunit tout cela dans la même application, avec un espace pour les partenaires et un autre pour l'équipe.",
      "L'application est en bêta fermée. Son code reste privé.",
    ],
    cadre: "Équipe",
    annee: "2026",
    etat: "Bêta fermée",
    familles: ["web"],
    techno: ["Next.js", "NestJS", "TypeScript", "PostgreSQL", "PWA"],
    liens: [],
    couverture: "cover-conexa",
    maquette: true,
    captures: [
      { id: "cap-conexa", legende: "Maquette : l'accueil, dessiné d'après l'application" },
    ],
    porte: { fond: "#1DB954", encre: "#07070A", lumiere: "#FFC7DE" },
  },
  {
    id: "contest",
    nom: "CONTEST",
    accroche: "Une boutique de mode taillée dans le pagne.",
    texte: [
      "Un concept de marque urbaine qui coupe des vêtements d'aujourd'hui dans le wax, le bogolan et le baoulé. Le nom se remplit de tissu, le pull traverse la page, chaque étoffe raconte d'où elle vient.",
      "Exercice de direction artistique et de mouvement, écrit sans framework.",
    ],
    cadre: "Concept personnel",
    annee: "2026",
    etat: "Concept",
    familles: ["web"],
    techno: ["HTML", "CSS", "JavaScript", "GSAP", "Lenis"],
    liens: [],
    couverture: "cover-contest",
    captures: [
      { id: "cap-contest", legende: "La vitrine" },
    ],
    porte: { fond: "#1C1714", encre: "#F4EFE4", lumiere: "#E07B22" },
  },
  {
    id: "legis",
    nom: "Legis",
    accroche: "Les textes de loi, lisibles et interrogeables.",
    texte: [
      "Lois, codes et décrets dorment dans des PDF, souvent scannés. Une première chaîne les lit, les met en forme et les range par paragraphe. Un moteur de recherche répond ensuite aux questions en citant le passage exact.",
      "Construit en équipe pendant le hackathon Delta Force. Le dépôt de l'équipe est privé.",
    ],
    cadre: "Hackathon, en équipe",
    annee: "2026",
    etat: "Prototype",
    familles: ["ia", "web"],
    techno: ["Python", "FastAPI", "Django", "RAG", "OCR", "React"],
    liens: [],
    couverture: "cover-legis",
    captures: [
      { id: "cap-legis", legende: "L'accueil de l'application du hackathon" },
    ],
    porte: { fond: "#7A1F2B", encre: "#FFFFFF", lumiere: "#F1D9A6" },
  },
  {
    id: "sih",
    nom: "Dossier hospitalier",
    accroche: "Projet d'équipe, confidentiel.",
    texte: [],
    cadre: "Équipe",
    annee: "2026",
    etat: "Privé",
    familles: ["web"],
    techno: [],
    liens: [],
    couverture: "",
    verrou: true,
    porte: { fond: "#0E6E83", encre: "#FFFFFF", lumiere: "#BDF3F0" },
  },
  {
    id: "federation",
    nom: "ERP de fédération",
    accroche: "Proposition spontanée, confidentielle.",
    texte: [],
    cadre: "Pour Shun, en équipe",
    annee: "2026",
    etat: "Proposition non officielle",
    familles: ["web"],
    techno: [],
    liens: [],
    couverture: "",
    verrou: true,
    porte: { fond: "#14532D", encre: "#FFFFFF", lumiere: "#F7D046" },
  },
  {
    id: "creance",
    nom: "Créance de proximité",
    accroche: "Projet d'équipe, confidentiel.",
    texte: [],
    cadre: "Équipe",
    annee: "2026",
    etat: "Bêta privée",
    familles: ["web"],
    techno: [],
    liens: [],
    couverture: "",
    verrou: true,
    porte: { fond: "#D9482B", encre: "#FFFFFF", lumiere: "#FFD9B0" },
  },
  {
    id: "gplus",
    nom: "G++",
    accroche: "Plusieurs boutiques, un seul colis, à retirer près de chez soi.",
    texte: [
      "Un service de livraison pour le commerce en ligne camerounais : les achats faits dans plusieurs boutiques sont regroupés, puis déposés dans un point relais du quartier. Un QR code suffit pour les retirer.",
      "Dossier de conception, modèle économique et prototype complet de l'interface.",
    ],
    cadre: "Conception",
    annee: "2026",
    etat: "Prototype d'interface",
    familles: ["web"],
    techno: ["Parcours client", "Prototype", "Architecture"],
    liens: [],
    couverture: "cover-gplus",
    captures: [
      { id: "cap-gplus-colis", legende: "Le point relais : les colis du jour" },
      { id: "cap-gplus-paiement", legende: "Le paiement au retrait, par Mobile Money" },
    ],
    porte: { fond: "#F2B705", encre: "#14110A", lumiere: "#FFF1B8" },
  },
  {
    id: "lotrans",
    nom: "ERP YK LOTRANS",
    accroche: "D'une pile de fichiers Excel à un seul outil.",
    texte: [
      "Pendant mon stage à Douala, j'ai fait passer l'entreprise d'Excel à un ERP : reprise des données, factures, devis et bons de commande générés, caméras et imprimantes connectées.",
      "Outil interne, code privé.",
    ],
    cadre: "Stage",
    annee: "2026",
    etat: "Interne",
    familles: ["web"],
    techno: ["ERP", "SQL", "Intégration matérielle"],
    liens: [],
    couverture: "cover-lotrans",
    maquette: true,
    captures: [
      { id: "cap-lotrans", legende: "Maquette : une facture d'exemple, aucune donnée réelle" },
    ],
    porte: { fond: "#24465E", encre: "#FFFFFF", lumiere: "#BFE3F5" },
  },
  {
    id: "linux",
    nom: "Linux Resource Manager",
    accroche: "Comprendre ce que fait sa machine, puis agir dessus.",
    texte: [
      "Un gestionnaire de processus pour le bureau Linux. Il explique la consommation du processeur, de la mémoire et du disque, puis permet d'intervenir : priorité, affinité, profils, signaux.",
      "Écrit en C avec GTK 4, avec onze suites de tests automatisés. J'ai conduit l'équipe et réalisé l'application.",
    ],
    cadre: "Chef d'équipe",
    annee: "2026",
    etat: "Dépôt privé",
    familles: ["systeme"],
    techno: ["C", "GTK 4", "libadwaita", "cgroups v2"],
    liens: [],
    couverture: "cover-linux",
    captures: [{ id: "cap-linux", legende: "La vue d'ensemble de l'application" }],
    porte: { fond: "#26262B", encre: "#FFFFFF", lumiere: "#7FE0A7" },
  },
  {
    id: "lasertag",
    nom: "Laser tag réel",
    accroche: "Six joueurs, une caméra sur chaque fusil, un serveur seul juge.",
    texte: [
      "Chaque joueur vise à travers la caméra de son fusil. Le serveur reconnaît la personne touchée à sa tenue et à sa position, puis retire les points de vie.",
      "La vision et le serveur fonctionnent et sont testés, module par module. L'application Android n'est pas terminée.",
    ],
    cadre: "Projet personnel",
    annee: "2026",
    etat: "En cours",
    familles: ["ia", "jeu", "systeme"],
    techno: ["Python", "Vision par ordinateur", "ArUco", "WebSocket"],
    liens: [],
    couverture: "cover-lasertag",
    captures: [
      { id: "cap-lasertag", legende: "L'écran de l'arbitre, avec une partie simulée" },
    ],
    porte: { fond: "#B3122E", encre: "#FFFFFF", lumiere: "#FF6B4A" },
  },
  {
    id: "muse",
    nom: "Muse",
    accroche: "Un assistant qui répond avec vos PDF, cite la page et avoue quand il ne sait pas.",
    texte: [
      "Un chatbot construit en cinq versions, de la machine locale jusqu'au cloud. Il cherche les passages utiles dans les documents, rédige sa réponse et donne ses sources.",
      "Chaque version a son guide d'apprentissage. La démonstration est hébergée gratuitement : elle peut mettre une minute à se réveiller.",
    ],
    cadre: "Projet d'étude",
    annee: "2025 → 2026",
    etat: "Démonstration",
    familles: ["ia"],
    techno: ["Python", "Embeddings", "RAG", "Docker"],
    liens: [{ nom: "Ouvrir la démonstration", href: "https://muse-rag-latest.onrender.com/", type: "site" }],
    couverture: "cover-muse",
    captures: [
      { id: "cap-muse", legende: "Une conversation d'exemple : il cite la page, ou dit qu'il ne sait pas" },
    ],
    porte: { fond: "#E8E2D4", encre: "#17140E", lumiere: "#FF7A3D" },
  },
  {
    id: "billets",
    nom: "Détecteur de faux billets",
    accroche: "Vrai ou faux ? Six mesures en millimètres suffisent.",
    texte: [
      "On saisit la diagonale, les hauteurs, les marges et la longueur d'un billet ; le modèle dit s'il est authentique ou contrefait.",
      "Une régression logistique entraînée sur 1 500 billets, avec environ 99 % de bonnes réponses sur le jeu de test, et une interface Streamlit pour l'essayer.",
    ],
    cadre: "Projet d'étude",
    annee: "2026",
    etat: "Application locale",
    familles: ["ia"],
    techno: ["Python", "scikit-learn", "Streamlit", "pandas"],
    liens: [],
    couverture: "cover-billets",
    captures: [
      { id: "cap-billets", legende: "Le verdict du modèle, avec sa probabilité" },
    ],
    porte: { fond: "#5A3E8C", encre: "#FFFFFF", lumiere: "#E4D3FF" },
  },
  {
    id: "frameart",
    nom: "Frame'Art",
    accroche: "Artistes et développeurs exposent ensemble.",
    texte: [
      "Une plateforme où des artistes et des développeurs montrent leurs œuvres au grand public et trouvent avec qui les prolonger.",
      "Projet à deux, code ouvert.",
    ],
    cadre: "À deux",
    annee: "2026",
    etat: "Code public",
    familles: ["web"],
    techno: ["React", "TypeScript", "FastAPI", "MongoDB"],
    liens: [{ nom: "Voir le code", href: gh("Fram-Art"), type: "github" }],
    couverture: "cover-frameart",
    captures: [
      { id: "cap-frameart", legende: "L'accueil, sur téléphone" },
    ],
    porte: { fond: "#C43D7A", encre: "#FFFFFF", lumiere: "#FFD3E5" },
  },
  {
    id: "serre",
    nom: "Serre connectée",
    accroche: "Une serre qui s'arrose toute seule.",
    texte: [
      "Des capteurs mesurent, une carte Arduino décide, la pompe arrose. Une interface web permet de suivre la culture à distance.",
      "Réalisée pendant mon stage à Innovatech, pour aider les agriculteurs à automatiser l'arrosage.",
    ],
    cadre: "Stage",
    annee: "2023 → 2024",
    etat: "Code public",
    familles: ["systeme"],
    techno: ["Arduino", "C++", "Capteurs", "HTML / CSS"],
    liens: [
      { nom: "Code de la serre", href: gh("serre-connecte-automatique"), type: "github" },
      { nom: "Interface web", href: gh("serre-connect-e-arduino"), type: "github" },
    ],
    couverture: "cover-serre",
    captures: [
      { id: "cap-serre", legende: "L'interface de la serre, avec des mesures d'exemple" },
    ],
    porte: { fond: "#2F7D3A", encre: "#FFFFFF", lumiere: "#D7F59A" },
  },
  {
    id: "lemba",
    nom: "LEMBA",
    accroche: "Un restaurant et ses traditions, mis en page.",
    texte: [
      "Le site vitrine d'une table camerounaise : présentation, plats, horaires et contact.",
      "Réalisé à plusieurs, en ligne sur Vercel.",
    ],
    cadre: "En équipe",
    annee: "2025",
    etat: "En ligne",
    familles: ["web"],
    techno: ["HTML", "CSS", "JavaScript"],
    liens: [
      { nom: "Ouvrir le site", href: "https://lemba-restauration.vercel.app", type: "site" },
      { nom: "Voir le code", href: gh("LEMBA-restauration"), type: "github" },
    ],
    couverture: "cover-lemba",
    captures: [
      { id: "cap-lemba", legende: "L'accueil du site" },
    ],
    porte: { fond: "#2B120C", encre: "#F3DFC1", lumiere: "#D9A441" },
  },
  {
    id: "campus",
    nom: "Campus de Polytechnique en 3D",
    accroche: "Mon école, reconstruite bâtiment par bâtiment.",
    texte: [
      "Des bâtiments de l'ENSPY photographiés sur place, puis modélisés dans Blender : blocs pédagogiques, amphithéâtre, portail.",
      "Les bâtiments se visitent dans l'atelier, un peu plus bas.",
    ],
    cadre: "Projet d'étude",
    annee: "2025",
    etat: "Modèles 3D",
    familles: ["3d"],
    techno: ["Blender", "Photographie", "FBX"],
    liens: [],
    couverture: "cover-campus",
    porte: { fond: "#B9612B", encre: "#FFFFFF", lumiere: "#FFE0B8" },
  },
  {
    id: "film",
    nom: "Nos terres, nos cultures, notre richesse",
    accroche: "Un court-métrage d'animation où deux enfants mènent l'enquête au marché.",
    texte: [
      "Le père de Maya cultive le manioc, la mère de Kevin l'arachide. Un jour de marché, une partie des récoltes disparaît. Sept minutes d'aventure et de comédie, au Cameroun.",
      "Le scénario et les planches de personnages sont faits. L'animation 3D est la prochaine étape.",
    ],
    cadre: "Court-métrage",
    annee: "2026",
    etat: "En préparation",
    familles: ["3d"],
    techno: ["Scénario", "Personnages", "Animation 3D"],
    liens: [],
    couverture: "cover-film",
    porte: { fond: "#E4572E", encre: "#FFFFFF", lumiere: "#FFE28A" },
  },
  {
    id: "raycast",
    nom: "RayCast 2D",
    accroche: "Calculer la lumière, pixel par pixel.",
    texte: [
      "Un moteur de rendu écrit en C++ : éclairage de Phong, reflets et ombres portées. On déplace la lampe à la souris et l'image se recalcule.",
    ],
    cadre: "Projet personnel",
    annee: "2025 → 2026",
    etat: "Code public",
    familles: ["systeme", "3d"],
    techno: ["C++", "SDL3", "Ray casting"],
    liens: [
      { nom: "Voir le code", href: gh("RayCast-Simulation-2D-Moteur-de-Rendu-Lumineux-Minimaliste"), type: "github" },
    ],
    couverture: "cover-raycast",
    maquette: true,
    porte: { fond: "#141414", encre: "#FFFFFF", lumiere: "#FFF3C4" },
  },
  {
    id: "sdlui",
    nom: "SDL-UI",
    accroche: "Boutons, panneaux et mise en page, écrits de zéro.",
    texte: [
      "Une bibliothèque C++ orientée objet pour construire des interfaces avec SDL3 : composants, disposition et gestion des événements.",
    ],
    cadre: "Projet personnel",
    annee: "2025 → 2026",
    etat: "Code public",
    familles: ["systeme"],
    techno: ["C++", "SDL3", "Bibliothèque"],
    liens: [{ nom: "Voir le code", href: gh("SDL-UI"), type: "github" }],
    couverture: "cover-sdlui",
    maquette: true,
    porte: { fond: "#3C5A99", encre: "#FFFFFF", lumiere: "#CFE0FF" },
  },
]

/** Les cinq mondes 3D, dans l'ordre du passage. */
export const mondes = ["essenza", "libert", "jball", "nkaplingua", "conexa"] as const
export type MondeId = (typeof mondes)[number]

export const projet = (id: string) => projets.find((p) => p.id === id)!

export type Depot = { nom: string; texte: string; annee: string; langage: string; famille: Famille; href: string }

/** Les autres dépôts publics : exercices, premiers jeux, outils. */
export const depots: Depot[] = [
  { nom: "RihenNatural", texte: "Simulations de phénomènes naturels", annee: "2025", langage: "C++", famille: "3d", href: gh("RihenNatural") },
  { nom: "moneyBillard", texte: "Billard à deux sur le même écran, l'ancêtre de Jball-poll", annee: "2026", langage: "Java", famille: "jeu", href: gh("moneyBillard") },
  { nom: "PROJET-M", texte: "Moteur d'autocomplétion", annee: "2025 → 2026", langage: "Python", famille: "ia", href: gh("PROJET-M") },
  { nom: "Prédiction des revenus", texte: "Comparaison de modèles et étude des biais, en équipe", annee: "2026", langage: "Python", famille: "ia", href: "https://github.com/Jojo-Ella/-prediction-revenus-menages-projet6" },
  { nom: "Rouler-Bouler", texte: "Les ressources d'un jeu de bille", annee: "2025", langage: "Unity", famille: "jeu", href: gh("confection-ROULER_BOULER") },
  { nom: "Magasin virtuel", texte: "Gestion d'un magasin en console", annee: "2025", langage: "C++", famille: "systeme", href: gh("gestion-d-un-magasin-virtuel") },
  { nom: "Les saveurs de Batié", texte: "Recettes de l'Ouest Cameroun", annee: "2025", langage: "HTML", famille: "web", href: gh("les-saveurs-de-batie") },
  { nom: "Tic-tac-toe web", texte: "Le morpion, version navigateur", annee: "2025 → 2026", langage: "JavaScript", famille: "jeu", href: gh("tic-tac-toe-web") },
  { nom: "Puissance 4", texte: "En console", annee: "2024", langage: "C++", famille: "jeu", href: gh("Puissance-4-jeux-") },
  { nom: "Le pendu", texte: "En console", annee: "2024", langage: "C++", famille: "jeu", href: gh("le-pendu") },
  { nom: "Tic-tac-toe", texte: "La première version, en console", annee: "2025", langage: "C++", famille: "jeu", href: gh("tic-tac-toe") },
  { nom: "Cookies game", texte: "Un cookie, un compteur, un clic", annee: "2024", langage: "Python", famille: "jeu", href: gh("cookies-game") },
  { nom: "Menu de jeu en arbre", texte: "Un arbre binaire pour naviguer dans un menu", annee: "2025", langage: "C++", famille: "systeme", href: gh("arbre-binaire-pour-menu-de-jeux-video") },
  { nom: "Animation de personnage", texte: "Piloter l'Animator d'Unity", annee: "2025", langage: "C#", famille: "jeu", href: gh("script-d-animation-de-perso-sur-unity") },
  { nom: "Déplacement de base", texte: "Faire marcher un personnage dans Unity", annee: "2025", langage: "C#", famille: "jeu", href: gh("Systeme-de-deplacment-basique") },
  { nom: "Écran de chargement", texte: "Une bicyclette animée en CSS", annee: "2025", langage: "CSS", famille: "web", href: gh("chargement-de-b-ycivltte") },
  { nom: "Programmation bas niveau", texte: "Exercices de C", annee: "2025", langage: "C", famille: "systeme", href: gh("rihen-low_level_programming") },
  { nom: "Administration système", texte: "Scripts d'administration", annee: "2025", langage: "Shell", famille: "systeme", href: gh("rihen-system_engineering-devops") },
  { nom: "Chaînes de caractères", texte: "Les fonctions de base réécrites", annee: "2024", langage: "C++", famille: "systeme", href: gh("fonction_chaines_char") },
  { nom: "Matrices carrées", texte: "Addition, produit, trace, déterminant", annee: "2024", langage: "C++", famille: "systeme", href: gh("operation-basique-sur-les-matrice-caree") },
  { nom: "Trigonométrie", texte: "Cosinus, sinus et tangente", annee: "2024", langage: "C++", famille: "systeme", href: gh("fonction-trigonometrique") },
  { nom: "Mathématiques en C++", texte: "Petits programmes de calcul", annee: "2024", langage: "C++", famille: "systeme", href: gh("programme-de-math-en-Cpp") },
]

/** Shun est une entreprise à part entière, pour laquelle Bryan travaille sur des projets. */
export const shun = {
  nom: "Shun",
  href: "/shun/",
  email: "shunentreprise@gmail.com",
  telephone: "+237 670 92 31 08",
  whatsapp: "https://wa.me/237670923108",
}
