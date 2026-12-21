import {
  siArduino,
  siBlender,
  siC,
  siCplusplus,
  siCss,
  siDocker,
  siFigma,
  siGit,
  siGreensock,
  siHtml5,
  siJavascript,
  siKubernetes,
  siLinux,
  siMongodb,
  siMysql,
  siNodedotjs,
  siPhp,
  siPython,
  siReact,
  siTailwindcss,
  siThreedotjs,
  siTypescript,
  siUnity,
  type SimpleIcon,
} from "simple-icons"

export type Skill = { name: string; icon: SimpleIcon }

export const profile = {
  name: "Bryan JUN GUCK",
  fullName: "Bryan JUN GUCK NGAPMOU",
  role: "Développeur & Créatif numérique",
  email: "bjunguck@gmail.com",
  phone: "+237 670 92 31 08",
  phoneHref: "+237670923108",
  location: "Yaoundé, Cameroun",
  linkedin: "https://www.linkedin.com/in/bryan-kelanjun-guck-ngapmou-b12736434",
  school: "ENSPY — École Nationale Supérieure Polytechnique de Yaoundé",
  availability: "Disponible pour un stage — dès février 2027",
  cv: "/cv-bryan-jun-guck.pdf",
  github: "https://github.com/junguck",
}

export const heroStats = [
  { value: 3, suffix: "e", label: "Année à l'ENSPY", sub: "Filière Art Numérique" },
  { value: 2, suffix: "", label: "Stages", sub: "Dev & électronique" },
  { value: 20, suffix: "+", label: "Technologies", sub: "Web, IA, 3D" },
]

export const navItems = [
  { label: "Accueil", href: "#accueil", id: "accueil" },
  { label: "À propos", href: "#apropos", id: "apropos" },
  { label: "Compétences", href: "#competences", id: "competences" },
  { label: "Services", href: "#services", id: "services" },
  { label: "Projets", href: "#projets", id: "projets" },
  { label: "Galerie", href: "#galerie", id: "galerie" },
  { label: "Parcours", href: "#parcours", id: "parcours" },
  { label: "Contact", href: "#contact", id: "contact" },
]

export const marqueeItems = [
  "React",
  "TypeScript",
  "Python",
  "Three.js",
  "GSAP",
  "Node.js",
  "Blender",
  "Docker",
  "MongoDB",
  "Unity",
  "Tailwind",
  "PHP",
]

export const skillGroups: { title: string; items: Skill[] }[] = [
  {
    title: "Front-end",
    items: [
      { name: "React", icon: siReact },
      { name: "TypeScript", icon: siTypescript },
      { name: "JavaScript", icon: siJavascript },
      { name: "HTML5", icon: siHtml5 },
      { name: "CSS3", icon: siCss },
      { name: "Tailwind", icon: siTailwindcss },
    ],
  },
  {
    title: "Back-end & IA",
    items: [
      { name: "Python", icon: siPython },
      { name: "Node.js", icon: siNodedotjs },
      { name: "PHP", icon: siPhp },
      { name: "C++", icon: siCplusplus },
      { name: "C", icon: siC },
      { name: "MySQL", icon: siMysql },
    ],
  },
  {
    title: "Création & 3D",
    items: [
      { name: "Three.js", icon: siThreedotjs },
      { name: "GSAP", icon: siGreensock },
      { name: "Blender", icon: siBlender },
      { name: "Unity", icon: siUnity },
      { name: "Figma", icon: siFigma },
      { name: "Arduino", icon: siArduino },
    ],
  },
  {
    title: "Outils & DevOps",
    items: [
      { name: "Git", icon: siGit },
      { name: "Docker", icon: siDocker },
      { name: "Kubernetes", icon: siKubernetes },
      { name: "Linux", icon: siLinux },
      { name: "MongoDB", icon: siMongodb },
      { name: "CMake", icon: siCplusplus },
    ],
  },
]

export type Project = {
  index: string
  title: string
  subtitle: string
  description: string
  year: string
  role: string
  tags: string[]
  variant: string
  accent: string
  url?: string
  poster?: boolean
}

export const projects: Project[] = [
  {
    index: "01",
    title: "ERP YK LOTRANS",
    subtitle: "Migration Excel → ERP",
    description:
      "Centralisation des fichiers de l'entreprise dans un ERP unique : imports de données, connexion des caméras et imprimantes, génération des factures, devis et bons de commande.",
    year: "2026",
    role: "Stage — développement",
    tags: ["ERP", "Intégration", "SQL"],
    variant: "erp",
    accent: "#9db9d2",
  },
  {
    index: "02",
    title: "Serre connectée",
    subtitle: "Automatisation agricole",
    description:
      "Conception d'une serre autonome à base de composants électroniques pour aider les agriculteurs à automatiser l'arrosage et le suivi de leurs cultures.",
    year: "2021 — 2022",
    role: "Stage — électronique",
    tags: ["Arduino", "Capteurs", "C++"],
    variant: "serre",
    accent: "#c9d6e2",
    url: "https://github.com/junguck/serre-connecte-automatique",
  },
  {
    index: "03",
    title: "Assistant RAG",
    subtitle: "Recherche documentaire",
    description:
      "Prototype d'assistant qui interroge un corpus de documents : découpage, embeddings et génération de réponses sourcées en Python.",
    year: "2025 — 2026",
    role: "Projet d'étude",
    tags: ["Python", "Embeddings", "RAG"],
    variant: "rag",
    accent: "#7d9cba",
    url: "https://muse-rag-latest.onrender.com/",
  },
  {
    index: "04",
    title: "Frame'Art",
    subtitle: "Plateforme d'art en ligne",
    description:
      "Plateforme de collaboration entre artistes et développeurs pour présenter et faire découvrir des œuvres au grand public.",
    year: "2026",
    role: "Projet d'équipe",
    tags: ["React", "TypeScript", "UI/UX"],
    variant: "frameart",
    accent: "#c9d6e2",
    url: "https://github.com/junguck/Fram-Art",
    poster: true,
  },
  {
    index: "05",
    title: "PROJET-M",
    subtitle: "Moteur d'autocomplétion",
    description:
      "Moteur d'autocomplétion simple : nettoyage du corpus, indexation et suggestions classées par pertinence, en Python.",
    year: "2025",
    role: "Projet personnel",
    tags: ["Python", "NLP", "Jupyter"],
    variant: "projetm",
    accent: "#7d9cba",
    url: "https://github.com/junguck/PROJET-M",
    poster: true,
  },
  {
    index: "06",
    title: "RayCast 2D",
    subtitle: "Moteur de rendu lumineux",
    description:
      "Simulation interactive des interactions lumière-matière en 2D : ray casting et éclairage par pixel en C++ avec SDL3.",
    year: "2025",
    role: "Projet système",
    tags: ["C++", "SDL3", "Ray casting"],
    variant: "raycast",
    accent: "#9db9d2",
    url: "https://github.com/junguck/RayCast-Simulation-2D-Moteur-de-Rendu-Lumineux-Minimaliste",
    poster: true,
  },
  {
    index: "07",
    title: "SDL-UI",
    subtitle: "Bibliothèque d'interfaces C++",
    description:
      "Bibliothèque C++ modulaire et orientée objet pour construire des interfaces avec SDL3 : widgets, mise en page et gestion des événements.",
    year: "2025",
    role: "Projet personnel",
    tags: ["C++", "SDL3", "Librairie"],
    variant: "sdlui",
    accent: "#c9d6e2",
    url: "https://github.com/junguck/SDL-UI",
    poster: true,
  },
  {
    index: "08",
    title: "LEMBA",
    subtitle: "Site de restauration",
    description:
      "Site vitrine pour une adresse de restauration : spécialités, menu et présentation, en ligne sur Vercel.",
    year: "2025",
    role: "Projet client",
    tags: ["HTML", "CSS", "JavaScript"],
    variant: "lemba",
    accent: "#9db9d2",
    url: "https://lemba-restauration.vercel.app",
    poster: true,
  },
]

// Emplacements photos de la galerie — images libres de droit (Unsplash),
// à remplacer par vos propres images dans public/images/.
export const gallery = [
  {
    src: "/public/images/IMG_4265 copie.JPG",
    alt: "Hackaton eGova",
    caption: "Hackaton eGova",
    place: "MINPOSTEL — Yaoundé",
    year: "2026",
  },
  {
    src: "/public/images/IMG_4104.JPG",
    alt: "Conference CITS",
    caption: "Conference CITS",
    place: "Palais des congret - yaounde",
    year: "2026",
  },
  {
    src: "/public/images/IMG_3991.JPG",
    alt: "Hackaton eGova",
    caption: "Hackaton eGova",
    place: "MINPOSTEL - Yaounde",
    year: "2026",
  },
  {
    src: "/src/assets/PXL_20261024_090810237_(1)[1].jpg",
    alt: "github devday",
    caption: "github devday",
    place: "SOMATEL - yaounde",
    year: "2026",
  },
]

export const services = [
  {
    title: "Développement web",
    description:
      "Des interfaces React rapides, accessibles et maintenables, du premier composant jusqu'à la mise en ligne.",
    items: ["React / TypeScript", "Intégration responsive", "Performance"],
    icon: "code",
    tint: "#173247",
  },
  {
    title: "Design d'interfaces",
    description:
      "Des maquettes claires et cohérentes, pensées pour l'usage réel : hiérarchie, mouvement et détails.",
    items: ["UI / UX", "Design system", "Prototypage"],
    icon: "design",
    tint: "#2a3f52",
  },
  {
    title: "IA & données",
    description:
      "Scripts Python, scraping, embeddings et assistants RAG pour faire parler vos documents.",
    items: ["Python", "RAG / embeddings", "Automatisation"],
    icon: "ai",
    tint: "#7d9cba",
  },
  {
    title: "3D & motion",
    description:
      "Scènes Three.js, modélisation Blender et animations GSAP pour des expériences mémorables.",
    items: ["Three.js", "GSAP", "Blender / Unity"],
    icon: "cube",
    tint: "#9db9d2",
  },
]

export const journey = [
  {
    period: "2026",
    title: "Stagiaire développement",
    org: "YK LOTRANS",
    place: "Douala, Cameroun",
    description:
      "Migration d'Excel vers un ERP centralisant les fonctions de l'entreprise, connexion du matériel et conception des documents opérationnels.",
    tag: "Stage · 2 mois",
  },
  {
    period: "2024 — en cours",
    title: "Ingénieur en Intelligence Artificielle",
    org: "ENSPY — Université de Yaoundé I",
    place: "Yaoundé, Cameroun",
    description:
      "Filière Art Numérique : développement, systèmes d'IA, modélisation 3D, design et motion design.",
    tag: "Formation",
  },
  {
    period: "2023 — 2024",
    title: "Stagiaire électronique",
    org: "Innovatech association",
    place: "Yaoundé, Cameroun",
    description:
      "Réalisation d'une serre connectée automatique à base de composants électroniques pour les agriculteurs.",
    tag: "Stage · 3 mois",
  },
  {
    period: "2024",
    title: "Baccalauréat TI",
    org: "Collège de la Retraite",
    place: "Yaoundé, Cameroun",
    description:
      "Parcours scientifique et technologique, premiers projets de code et de création numérique.",
    tag: "Diplôme",
  },
]

export const certifications = [
  {
    title: "NLP Course",
    issuer: "Hugging Face",
    date: "En cours — 2026",
    note: "Traitement du langage : tokenisation, transformers et fine-tuning — parcours en cours.",
  },
  {
    title: "Fundamentals of Agents",
    issuer: "Hugging Face",
    date: "2026",
    note: "Foundations of Agents, cours Hugging Face Agents.",
  },
  {
    title: "Python for Data Science",
    issuer: "Microsoft",
    date: "Août 2025",
    note: "Manipulation de données, analyse et bases du machine learning.",
  },
  {
    title: "Word & PowerPoint avancé",
    issuer: "Cursa",
    date: "Juin 2025",
    note: "Mise en page avancée et présentations professionnelles.",
  },
]

export const languages = [
  { name: "Français", level: "Natif", value: 100 },
  { name: "Anglais", level: "Intermédiaire", value: 45 },
  { name: "Chinois", level: "Amateur", value: 10 },
]

export const aboutPoints = [
  "Rigoureux dans le code comme dans la mise en page",
  "À l'aise entre développement, design et 3D",
  "Curieux des nouveaux outils et des systèmes d'IA",
]
