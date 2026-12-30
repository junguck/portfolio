import type { Lecture, NomTableau } from "./moteur"

type Ecran = { nom: NomTableau; el: HTMLElement; haut: number; course: number }
type Texte = { el: HTMLElement; ecran: number; de: number; a: number; vu: boolean }

/** D'une affiche à l'autre par une porte : à partir de `des`, la suivante est déjà en mouvement derrière. */
const PASSAGES: Partial<Record<NomTableau, { vers: NomTableau; des: number; elan: number }>> = {
  ouvert: { vers: "lettres", des: 0.7, elan: 0.4 },
  lettres: { vers: "nuit", des: 0.7, elan: 0.25 },
}

/** Encre du cadre fixe (menu, signature) et couleur du navigateur, selon ce qui remplit l'écran. */
function ambiance(l: Lecture | null): [encre: string, couleur: string, signature: string] {
  if (!l) return ["noire", "#ecebe9", "non"]
  const { actif: a, p } = l
  if (a === "ouvert") return p > 0.74 ? ["noire", "#ff8a45", "mot"] : ["claire", "#000000", "oui"]
  if (a === "lettres") return p > 0.9 ? ["claire", "#000000", "mot"] : ["noire", "#ff5114", "mot"]
  if (a === "nuit") return p > 0.944 ? ["noire", "#ff6d27", "mot"] : ["claire", "#000000", p > 0.75 ? "oui" : "mot"]
  if (a === "cadran") return p < 0.08 ? ["noire", "#ff6d27", "mot"] : ["claire", "#1c1c1c", p < 0.24 ? "non" : "mot"]
  return ["claire", "#000000", "non"]
}

/**
 * Relie la page au moteur : chaque section `[data-tableau]` a une course de défilement, et les textes
 * `[data-de][data-a]` n'apparaissent que sur leur portion de course.
 */
export function creerParcours(racine: HTMLElement) {
  let ecrans: Ecran[] = []
  let textes: Texte[] = []
  let vue = 1
  let galerie = Infinity
  let etat = ""
  let avant = 0
  let menu = ""
  const teinte = document.querySelector<HTMLMetaElement>("meta[name=theme-color]")

  const mesurer = () => {
    vue = racine.querySelector<HTMLElement>("[data-toile]")?.clientHeight || window.innerHeight
    const haut = (el: Element) => el.getBoundingClientRect().top + window.scrollY
    ecrans = [...racine.querySelectorAll<HTMLElement>("[data-tableau]")].map((el) => ({
      nom: el.dataset.tableau as NomTableau,
      el,
      haut: haut(el),
      course: el.dataset.tableau === "bulle" ? vue : Math.max(1, el.offsetHeight - vue),
    }))
    const mur = racine.querySelector("[data-mur]")
    galerie = mur ? haut(mur) : Infinity
    textes = [...racine.querySelectorAll<HTMLElement>("[data-de]")].flatMap((el) => {
      const ecran = ecrans.findIndex((e) => e.el.contains(el))
      return ecran < 0 ? [] : [{ el, ecran, de: Number(el.dataset.de), a: Number(el.dataset.a ?? 9), vu: el.dataset.vu === "oui" }]
    })
  }
  mesurer()
  const observateur = new ResizeObserver(mesurer)
  observateur.observe(racine)

  const progres = (i: number, y: number) => (y - ecrans[i].haut) / ecrans[i].course

  const choisir = (y: number): Lecture | null => {
    const bulle = ecrans.findIndex((e) => e.nom === "bulle")
    if (bulle >= 0 && y > ecrans[bulle].haut - vue) return { actif: "bulle", p: progres(bulle, y) }
    if (y >= galerie) return null
    let i = 0
    while (i < ecrans.length - 1 && y >= ecrans[i + 1].haut) i++
    if (!ecrans[i]) return null
    const actif = ecrans[i].nom
    const p = Math.min(1, Math.max(0, progres(i, y)))
    const passage = PASSAGES[actif]
    if (passage && p > passage.des) return { actif, p, suivant: passage.vers, pSuivant: (p - 1) * passage.elan }
    return { actif, p }
  }

  return {
    /** Position (px) correspondant à une progression donnée dans un écran. */
    position(nom: NomTableau, p: number) {
      const e = ecrans.find((x) => x.nom === nom)
      return e ? e.haut + e.course * p : 0
    },
    /** Position où le texte qui contient cet élément est affiché ; null s'il l'est déjà. */
    positionDe(el: Element) {
      const t = textes.find((x) => x.el.contains(el))
      if (!t || t.vu) return null
      const e = ecrans[t.ecran]
      return e.haut + e.course * (Math.max(0, t.de) + Math.min(1, t.a)) * 0.5
    },
    lire(y: number): Lecture | null {
      for (const t of textes) {
        const p = progres(t.ecran, y)
        const vu = p >= t.de && p <= t.a
        if (vu !== t.vu) {
          t.vu = vu
          t.el.dataset.vu = vu ? "oui" : "non"
        }
      }
      const lecture = choisir(y)
      // Hors des affiches 3D, le menu s'efface en descendant et revient dès qu'on remonte.
      if (Math.abs(y - avant) > 3) {
        const voulu = y < galerie - 60 ? "libre" : y > avant ? "non" : "pose"
        avant = y
        if (voulu !== menu) racine.dataset.menu = menu = voulu
      }
      // Le mur clair passe sous le menu un peu avant de couvrir l'écran.
      const [encre, couleur, signature] = ambiance(y > galerie - 60 && lecture?.actif !== "bulle" ? null : lecture?.actif === "bulle" && lecture.p < -0.06 ? null : lecture)
      const nouveau = encre + couleur + signature
      if (nouveau !== etat) {
        etat = nouveau
        racine.dataset.encre = encre
        racine.dataset.signature = y > galerie - vue * 0.9 ? "non" : signature
        teinte?.setAttribute("content", couleur)
      }
      return lecture
    },
    liberer: () => observateur.disconnect(),
  }
}

export type Parcours = ReturnType<typeof creerParcours>
