import {
  siArduino, siBlender, siC, siCplusplus, siDocker, siFastapi, siFigma, siGsap, siGtk, siLinux, siNestjs, siNextdotjs, siNodedotjs,
  siPhp, siPython, siPytorch, siReact, siScikitlearn, siStreamlit, siTailwindcss, siThreedotjs, siTypescript, siUnity, type SimpleIcon,
} from "simple-icons"

const ICONES: Record<string, SimpleIcon> = {
  React: siReact, TypeScript: siTypescript, "Next.js": siNextdotjs, "Node.js": siNodedotjs, NestJS: siNestjs, PHP: siPhp, Figma: siFigma,
  Tailwind: siTailwindcss, Python: siPython, FastAPI: siFastapi, PyTorch: siPytorch, "scikit-learn": siScikitlearn, Streamlit: siStreamlit,
  "Three.js": siThreedotjs, GSAP: siGsap, Blender: siBlender, Unity: siUnity, C: siC, "C++": siCplusplus, "GTK 4": siGtk, Linux: siLinux,
  Arduino: siArduino, Docker: siDocker,
}

/** Logos absents de simple-icons, servis en fichiers. */
const FICHIERS: Record<string, string> = { Java: "/logos/java.svg", SDL3: "/logos/sdl.svg" }

/** Le logo officiel d'un outil ; rien pour les notions qui n'en ont pas (RAG, prototypage…). */
export default function Logo({ nom }: { nom: string }) {
  if (FICHIERS[nom]) return <img src={FICHIERS[nom]} alt="" width="24" height="24" loading="lazy" className="outils-image" />
  const icone = ICONES[nom]
  if (!icone) return null
  // Les logos noirs ou blancs prennent l'encre du site, pour rester visibles de jour comme de nuit.
  const neutre = icone.hex === "000000" || icone.hex === "FFFFFF"
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill={neutre ? "currentColor" : `#${icone.hex}`}>
      <path d={icone.path} />
    </svg>
  )
}
