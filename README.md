# Portfolio — Bryan JUN GUCK

Portfolio personnel en noir et blanc, avec des traces de bleu foncé et des aplats de couleur (aucun dégradé) : React 19 + TypeScript + Vite, animations **GSAP ScrollTrigger**, smooth scroll **Lenis**, shader **WebGL** de liquide avec bulles en fond du héros (React Three Fiber), **thèmes sombre et clair** et formulaire de contact façon lettre. Sections pleine largeur sur le fond, sans panneaux flottants.

## Lancer le projet

```bash
npm install
npm run dev     # http://localhost:5173
npm run build   # build de production dans dist/
npm run preview # prévisualiser le build
```

## Sections

Héros · bandeau technos · à propos · compétences + langues · services · projets (galerie horizontale épinglée, 8 cartes) · galerie photo · citation · parcours · certifications · contact.

Les projets GitHub publics (Frame'Art, PROJET-M, RayCast 2D, SDL-UI, LEMBA…) sont dans `projects` avec leur `url` ; le bouton « Voir le projet » ouvre le dépôt ou la démo. Chaque carte a son propre style graphique dans `src/components/covers/` : ERP marron et blanc, serre IoT sur photo, chat Muse pour le RAG, galerie musée pour Frame'Art, terminal pour PROJET-M, Dear ImGui pour RayCast 2D et SDL-UI, menu chic pour LEMBA.

## Où modifier les contenus

- **Textes, projets, dates, liens** : `src/data.ts` (github.com/junguck). Le visuel de chaque carte vient de [ProjectCover.tsx](src/components/ProjectCover.tsx) (contenu par `variant`), remplaçable par une vraie capture en changeant le composant dans [Projects.tsx](src/components/Projects.tsx).
- **Certifications** : `certifications` dans `src/data.ts` ; une date commençant par « En cours » affiche une pastille d'accent.
- **Photos de la galerie** : remplacer les fichiers de `public/images/` puis ajuster `gallery` dans `src/data.ts`. Les images actuelles sont des photos libres de droit (Unsplash) servant d'emplacements de démonstration.
- **Portrait** : `public/portrait.jpg` (héros et à propos).
- **CV** : `public/cv-bryan-jun-guck.pdf`.
- **Couleurs et thèmes** : variables `--bg`, `--fg`, `--muted`, `--line`, `--surface`, `--accent`, `--accent-deep` en haut de `src/index.css` (`:root` = sombre, `html.light` = clair). Les surfaces sont volontairement unicolores, sans dégradé.
- **Polices** : Anton (titres), Space Grotesk (texte), Instrument Serif italique (signature et lettre), JetBrains Mono (labels) — chargées dans `index.html` et déclarées dans `tailwind.config.js`.
- **Lettre de contact** : le formulaire est une feuille de papier crème indépendante du thème, définie dans `src/components/Contact.tsx` (classes `.letter-label` et `.letter-field` dans `src/index.css`).

## Thème clair / sombre

Le bouton soleil/lune de la barre de navigation bascule la classe `light` sur `<html>` et mémorise le choix dans `localStorage`. Le thème est appliqué avant le premier rendu par un petit script dans `index.html`, pour éviter un flash.

## Animations

- Lenis branché au ticker GSAP : ScrollTrigger reste synchrone, les ancres défilent en douceur.
- Préchargeur (compteur + volet) puis intro séquencée du héros (mots masqués, flou, révélation du portrait).
- Fond du héros : shader GLSL de liquide (bruit fractal animé) avec bulles qui montent, réfraction du liquide à l'intérieur, reflets et lueur qui suit le curseur (`src/components/LiquidScene.tsx`).
- Titres révélés mot par mot, sections en `data-reveal`, parallaxe en `data-parallax`.
- Bandeau technos accéléré par la vitesse de scroll.
- Projets : section épinglée et translation horizontale sur desktop (≥ 1024 px), balayage tactile sur mobile.
- Galerie : cartes `sticky` empilées avec parallaxe des images.
- Portraits flottants, boutons magnétiques, cartes inclinées, curseur personnalisé, barre de progression.
- `prefers-reduced-motion` désactive les mouvements lourds.

## Crédits photos

Photos d'emplacement : Unsplash (licence Unsplash, usage libre). Remplaçables sans modifier le code tant que les noms de fichiers restent identiques.

Photo de serre (`public/images/serre-plante.jpg`) : Stussll, CC BY-SA 4.0, via Wikimedia Commons — « Tomato plants being grown in a greenhouse ».

Les visuels des cartes projets sont des illustrations vectorielles / mises en page codées (aucune image générée par IA) ; elles peuvent être remplacées par des captures réelles.
