/** Identité, parcours et compétences. Tout ce qui s'affiche sur Bryan part d'ici. */
export const profil = {
  nom: "Bryan JUN GUCK",
  metier: "Développeur & créatif numérique",
  email: "bjunguck@gmail.com",
  telephone: "+237 670 92 31 08",
  telephoneHref: "tel:+237670923108",
  whatsapp: "https://wa.me/237670923108",
  lieu: "Yaoundé, Cameroun",
  linkedin: "https://www.linkedin.com/in/bryan-kelanjun-guck-ngapmou-b12736434",
  github: "https://github.com/junguck",
  cv: "/cv-bryan-jun-guck.pdf",
  ecole: "ENSPY, École Nationale Supérieure Polytechnique de Yaoundé",
  disponibilite: "Disponible pour un stage dès février 2027",
}

export const presentation = [
  "Élève ingénieur en intelligence artificielle à l'ENSPY, filière Art Numérique, j'ai commencé par démonter des objets et écrire mes premiers scripts. Aujourd'hui je passe du prototype au site en production sans perdre le souci du détail.",
  "Mon terrain de jeu : des interfaces React propres, des scripts Python qui font parler les données, des scènes 3D et des animations qui donnent du relief. J'aime les projets où la technique et le design avancent ensemble.",
]

/** Le trousseau : une clé par outil d'IA. Les logos appartiennent à leurs éditeurs. */
export const cles = [
  { nom: "Claude Code", texte: "Un agent qui code dans le terminal. Ce site a été construit avec lui.", logo: "/logos/claude-code.svg", couleur: "#d97757", encre: "#14110a" },
  { nom: "ChatGPT", texte: "L'assistant d'OpenAI, pour dégrossir une idée ou éclaircir une notion.", logo: "/logos/chatgpt.svg", couleur: "#111111", encre: "#ffffff" },
  { nom: "Gemini", texte: "L'assistant de Google, pour croiser du texte, des images et de longs documents.", logo: "/logos/gemini.svg", couleur: "#6b4fa8", encre: "#ffffff" },
  { nom: "DeepSeek", texte: "Des modèles ouverts, pour le code et les raisonnements étape par étape.", logo: "/logos/deepseek.svg", couleur: "#3d57dd", encre: "#ffffff" },
  { nom: "Freebuff", texte: "Un agent de code gratuit : il écrit, lance et teste.", logo: "/logos/freebuff.webp", couleur: "#3a4a2a", encre: "#ffffff" },
  { nom: "Voicebox", texte: "Un studio vocal open source qui tourne en local. J'en ai fait un fork pour l'étudier.", logo: "/logos/voicebox.webp", couleur: "#c9a02c", encre: "#14110a" },
]

export type Branche = { nom: string; texte: string; etat: string; fusion: boolean; href?: string }

/** Contributions et forks. Rien n'est annoncé « accepté » sans pull request fusionnée. */
export const branches: Branche[] = [
  { nom: "is-a-dev/register", texte: "Le registre ouvert qui donne son adresse à ce site. Première demande à corriger, la seconde est passée.", etat: "Pull request acceptée", fusion: true, href: "https://github.com/is-a-dev/register/pull/66936" },
  { nom: "NkapLingua", texte: "Langues, canaux, base de mots : chaque étape est relue dans une pull request.", etat: "Fusionné", fusion: true, href: "https://github.com/junguck/nkaplingua/pulls?q=is%3Apr+is%3Amerged" },
  { nom: "Linux Resource Manager", texte: "27 tickets, une pull request pour chacun. Le dépôt est privé.", etat: "Fusionné", fusion: true },
  { nom: "jamiepine/voicebox", texte: "Cloner une voix, dicter, générer la parole.", etat: "Fork à l'étude", fusion: false, href: "https://github.com/junguck/voicebox" },
  { nom: "lcy362/agnes-video-generator", texte: "D'un texte à une vidéo, avec narration et sous-titres.", etat: "Fork à l'étude", fusion: false, href: "https://github.com/junguck/agnes-video-generator" },
  { nom: "Anil-matcha/Open-Generative-AI", texte: "Un studio d'images et de vidéos générées.", etat: "Fork à l'étude", fusion: false, href: "https://github.com/junguck/Open-Generative-AI" },
  { nom: "Beginsangod/RIHENNATURAL", texte: "Un moteur 2D en C++ et SDL3, avec une simulation de feu.", etat: "Fork à l'étude", fusion: false, href: "https://github.com/junguck/RIHENNATURAL-1" },
]

export const services = [
  {
    titre: "Développement web",
    texte: "Des interfaces React rapides, accessibles et maintenables, du premier composant jusqu'à la mise en ligne.",
    outils: ["React", "TypeScript", "Next.js", "Node.js", "NestJS", "Java", "PHP"],
  },
  {
    titre: "Design d'interfaces",
    texte: "Des maquettes claires et cohérentes, pensées pour l'usage réel : hiérarchie, mouvement et détails.",
    outils: ["Figma", "Design system", "Prototypage", "Tailwind"],
  },
  {
    titre: "IA et données",
    texte: "Scripts Python, embeddings et assistants qui répondent à partir de vos documents, sources à l'appui.",
    outils: ["Python", "RAG", "FastAPI", "PyTorch", "scikit-learn", "Streamlit"],
  },
  {
    titre: "3D et motion",
    texte: "Scènes Three.js, modélisation Blender, jeux Unity et animations GSAP.",
    outils: ["Three.js", "GSAP", "Blender", "Unity", "GLSL"],
  },
  {
    titre: "Système et électronique",
    texte: "Du C proche de la machine jusqu'au capteur soudé sur sa carte.",
    outils: ["C", "C++", "SDL3", "GTK 4", "Linux", "Arduino", "Docker"],
  },
]

export const parcours = [
  {
    periode: "2026",
    titre: "Stagiaire développement",
    lieu: "YK LOTRANS, Douala",
    texte:
      "Migration d'Excel vers un ERP qui centralise les fonctions de l'entreprise, connexion des caméras et des imprimantes, conception des factures, devis et bons de commande.",
    type: "Stage de 2 mois",
  },
  {
    periode: "2024 → aujourd'hui",
    titre: "Ingénieur en intelligence artificielle",
    lieu: "ENSPY, Université de Yaoundé I",
    texte: "Filière Art Numérique, troisième année : développement, systèmes d'IA, modélisation 3D, design et motion design.",
    type: "Formation",
  },
  {
    periode: "2024",
    titre: "Baccalauréat TI",
    lieu: "Collège de la Retraite, Yaoundé",
    texte: "Parcours scientifique et technologique, premiers projets de code et de création numérique.",
    type: "Diplôme",
  },
  {
    periode: "2023 → 2024",
    titre: "Stagiaire électronique",
    lieu: "Innovatech association, Yaoundé",
    texte: "Réalisation d'une serre connectée automatique pour les agriculteurs, à base de composants électroniques.",
    type: "Stage de 3 mois",
  },
]

export const certifications = [
  { titre: "NLP Course", par: "Hugging Face", date: "En cours", texte: "Tokenisation, transformers et fine-tuning." },
  { titre: "Fundamentals of Agents", par: "Hugging Face", date: "2026", texte: "Bases des agents d'IA." },
  { titre: "Python for Data Science", par: "Microsoft", date: "Août 2025", texte: "Données, analyse et bases du machine learning." },
  { titre: "Word & PowerPoint avancé", par: "Cursa", date: "Juin 2025", texte: "Mise en page et présentations professionnelles." },
]

export const langues = [
  { nom: "Français", niveau: "natif" },
  { nom: "Anglais", niveau: "intermédiaire" },
  { nom: "Chinois", niveau: "amateur" },
]

export const photos = [
  { id: "photo-hackathon-code", legende: "Hackathon e-GovA", lieu: "MINPOSTEL, Yaoundé" },
  { id: "photo-egova-scene", legende: "Conférence CITS", lieu: "Palais des Congrès, Yaoundé" },
  { id: "photo-hackathon-equipe", legende: "Hackathon e-GovA", lieu: "MINPOSTEL, Yaoundé" },
  { id: "photo-devday", legende: "GitHub Dev Days", lieu: "SOMATEL, Yaoundé" },
  { id: "photo-hackathon-table", legende: "Hackathon e-GovA", lieu: "MINPOSTEL, Yaoundé" },
  { id: "photo-hackathon-dos", legende: "Hackathon e-GovA", lieu: "MINPOSTEL, Yaoundé" },
]
