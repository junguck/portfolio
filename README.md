# Portfolio de Bryan JUN GUCK

En ligne sur [junguck.is-a.dev](https://junguck.is-a.dev). Derrière chaque porte, un projet.

À l'entrée, on choisit : la **version simple** (`/simple/`, légère, sans 3D ni shader) ou la **version Jun**. Le choix vaut pour la visite en cours ; `/?choix` redonne l'écran d'entrée et `/?version=jun` le passe.

Le « n » de « bryan » est une porte. On la franchit en défilant, puis on traverse cinq mondes 3D (Essenza, Libert, Jball-poll, NkapLingua, Conexa) jusqu'à l'entreprise [Shun](https://junguck.is-a.dev/shun/). Viennent ensuite tous les projets, l'atelier, le labo, le parcours et le contact.

## Lancer le projet

```bash
npm install
npm run dev      # http://localhost:5199
npm run build    # vérifie les types puis construit dist/
npm run lint
```

## Modifier le contenu

| Quoi | Où |
| --- | --- |
| Projets, liens, dépôts publics | `src/data/projets.ts` |
| Identité, parcours, services, certifications | `src/data/profil.ts` |
| Images (AVIF + WebP) | `public/media/`, décrites dans `src/data/media.json` |
| CV | `public/cv-bryan-jun-guck.pdf` |
| Couleurs jour et nuit, polices | `src/styles/base.css` |

Pour ajouter un projet : une entrée dans `projets.ts`, une image `cover-<id>` (fiche) et une image `app-<id>` (aperçu dans la porte) dans `public/media/`, avec leurs lignes dans `media.json`.

## Comment c'est fait

- `src/entree/` : l'écran de choix. Rien de la 3D n'est chargé avant
- `simple/` : la version simple, avec son propre code et sa propre configuration Tailwind (contenu dans `simple/src/data.ts`)
- `src/accueil/` : la scène d'accueil (lettres sur gonds, silhouette qui révèle le portrait, simulation de fluide sous le pointeur)
- `src/passage/` : le moteur qui passe d'un monde à l'autre. Le monde suivant est rendu dans une texture, affichée dans l'ouverture de la porte
- `src/worlds/` : un dossier par monde, tous sur le même contrat (`types.ts`)
- `src/site/` : le reste de la page
- `src/lab/` et `src/atelier/` : expériences interactives, affiches, personnages, campus 3D
- `shun/` et `src/shun/` : la page de l'entreprise Shun
- `dev/` : pages de développement, absentes du site construit (par exemple `/dev/monde.html?w=essenza`)

Trois niveaux de rendu sont choisis selon l'appareil : `high`, `low`, et `static` (images fixes, pour le mouvement réduit ou l'absence de WebGL). Pour les essayer : `?qualite=static`.

Les photos et vidéos d'origine sont dans `originaux/`, hors du site publié.

## Mise en ligne

Chaque envoi sur `main` publie le site avec GitHub Pages (`.github/workflows/deploy.yml`). Le nom de domaine vient de `public/CNAME`.
