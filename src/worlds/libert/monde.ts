import * as THREE from "three"
import { creerChambre } from "./chambre"
import { creerFeuilles, type Vol } from "./feuilles"
import * as images from "./images"
import { BLOC, creerLivre, type Posture } from "./livre"
import { creerCommuns, creerOmbre, textureMatieres, textureToile, type Palier } from "./lumiere"
import { entre, lisse, lourd, piste } from "./outils"
import { CAMERA_HAUTE, CAMERA_LARGE, ECART, LIVRE, TRAIT } from "./partition"
import { creerVille } from "./ville"

/** Dessous du bloc quand le livre est couché dans sa jaquette. */
const COUCHE = 0.035

export function creerMonde(palier: Palier) {
  const matieres = textureMatieres()
  const toile = textureToile()
  const communs = creerCommuns(matieres, toile)
  const blanche = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  const noire = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
  blanche.needsUpdate = noire.needsUpdate = true
  const u = {
    uPages: { value: blanche as THREE.Texture },
    uJaquette: { value: blanche as THREE.Texture },
    uGardes: { value: blanche as THREE.Texture },
    uCouvertures: { value: blanche as THREE.Texture },
    uDos: { value: noire as THREE.Texture },
  }

  const ombre = creerOmbre(palier, communs)
  const chambre = creerChambre(palier, communs)
  const feuilles = creerFeuilles(palier, communs, u.uPages)
  const livre = creerLivre(palier, communs, u)
  const ville = creerVille(palier, communs, u)
  const racine = new THREE.Group()
  racine.add(...chambre.maillages, feuilles.maillage, livre.jaquette, livre.pages, ville.maillage)
  ombre.scene.add(feuilles.ombre, ...livre.ombres, ville.ombre)

  const large = piste(CAMERA_LARGE)
  const haute = piste(CAMERA_HAUTE)
  const pisteLivre = piste(LIVRE)
  const pisteTrait = piste(TRAIT)
  const pisteEcart = piste(ECART)
  const cam = new Float64Array(9)
  const pose = new Float64Array(6)
  const un = new Float64Array(1)
  const E = new THREE.Euler(0, 0, 0, "YXZ")
  const Q = new THREE.Quaternion()
  const P = new THREE.Vector3()
  const UNITE = new THREE.Vector3(1, 1, 1)
  const M = new THREE.Matrix4()
  const R = new THREE.Matrix4()
  const cadre = { enabled: true, fullWidth: 1, fullHeight: 1, offsetX: 0, offsetY: 0, width: 1, height: 1 }
  const vol: Vol = { temps: 0, flux: 0, tete: 0, queue: 0, pile: 0, chute: 0, agitation: 0, haut: false }
  const posture: Posture = { pile: 0, vrac: 1, dos: 0, plat: 0, ouvert: 0, rabat: 0, ecart: 0, temps: 0 }

  /** Dessine et envoie les images une par une, une tâche par image affichée. */
  function preparer(gl: THREE.WebGLRenderer) {
    let vivant = true
    const faites: THREE.Texture[] = []
    const pas = () => new Promise<void>((r) => requestAnimationFrame(() => r()))
    const poser = (cible: { value: THREE.Texture }, canvas: HTMLCanvasElement, masque = false) => {
      const t = new THREE.CanvasTexture(canvas)
      t.anisotropy = palier === "high" ? 8 : 4
      if (masque) t.format = THREE.RedFormat
      else t.colorSpace = THREE.SRGBColorSpace
      gl.initTexture(t)
      faites.push(t)
      cible.value = t
    }
    const k = palier === "high" ? 1 : 0.5
    const taches: (() => void)[] = []
    const page = 1024 * k
    const planche = images.toile(page * 2, page * 3)
    planche.ctx.fillStyle = "#FFF"
    planche.ctx.fillRect(0, 0, page * 2, page * 3)
    for (let i = 0; i < images.NB_PAGES; i++) taches.push(() => images.dessinerPage(planche.ctx, i, page))
    taches.push(() => poser(u.uPages, planche.canvas))
    taches.push(() => poser(u.uJaquette, images.jaquette(1344 * k)))
    taches.push(() => poser(u.uGardes, images.gardes(1024 * k)))
    const cote = 512 * k
    const atlas = images.toile(cote * 4, cote * 3)
    images.COUVERTURES.forEach((_, i) => taches.push(() => images.poserCouverture(atlas.ctx, i, cote)))
    taches.push(() => poser(u.uCouvertures, atlas.canvas))
    taches.push(() => poser(u.uDos, images.dosImprimes(1024 * k), true))
    void (async () => {
      await images.chargerPolice()
      for (const t of taches) {
        await pas()
        if (!vivant) return
        t()
      }
    })()
    return () => {
      vivant = false
      for (const t of faites) t.dispose()
      u.uPages.value = u.uJaquette.value = u.uGardes.value = u.uCouvertures.value = blanche
      u.uDos.value = noire
    }
  }

  function maj(gl: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, largeur: number, hauteur: number, p: number, px: number, py: number, vitesse: number, temps: number, dt: number) {
    const portrait = largeur < hauteur
    ;(portrait ? haute : large)(p, cam)
    const [cx, cy, cz, d, az, el, ox, oy, demi] = cam
    const a = az + px * 0.055
    const e = el + py * 0.02
    camera.fov = 35
    camera.position.set(cx + d * Math.sin(a) * Math.cos(e), Math.max(0.35, cy + d * Math.sin(e)), cz + d * Math.cos(a) * Math.cos(e))
    camera.lookAt(cx, cy, cz)
    // Décentrement d'objectif : le sujet glisse dans l'image sans changer de perspective
    cadre.offsetX = -ox / 2
    cadre.offsetY = oy / 2
    camera.view = cadre

    // Lumières
    const nuit = lourd(0.61, 0.735, p)
    const lueur = lisse(0.625, 0.76, p)
    communs.uTemps.value = temps
    communs.uAspect.value = largeur / hauteur
    communs.uHalo.value.set(ox, oy, portrait ? 1.5 : 0.95, 0.62)
    communs.uNuit.value = nuit
    communs.uLueur.value.set(entre(0.05, portrait ? 0.62 : 1.05, lisse(0.65, 0.95, p)), entre(0.3, 1.5, lisse(0.65, 0.9, p)), lueur * 1.35, entre(0.45, 1, lisse(0.65, 0.8, p)))
    communs.uFoyerForce.value = lueur * 2.6
    const loin = lisse(0.44, 0.5, p)
    communs.uBrume.value.set(entre(15, 60, loin), entre(43, 120, loin))
    pisteTrait(p, un)
    const force = lisse(0.002, 0.022, p) * (1 - lisse(0.25, 0.275, p))
    communs.uBarre.value.set(0, un[0] + 0.012 * Math.sin(temps * 1.7), 0.44, entre(1.08, portrait ? 1.3 : 1.8, lisse(0.084, 0.128, p)))
    communs.uBarreForce.value = force * (1 + 0.04 * Math.sin(temps * 7.3))
    chambre.trait.visible = force > 0

    const contact = communs.uContact.value
    if (p > 0.44) {
      contact.set(0, -6, 4.33, 1.05)
      communs.uContactForce.value = 0.62 * lisse(0.45, 0.5, p) * (1 - lisse(0.6, 0.66, p))
    } else {
      const deplie = lisse(0.27, 0.294, p) * (1 - lisse(0.32, 0.34, p))
      contact.set(-0.62 * deplie, 0, 0.52 + 0.62 * deplie, 0.77)
      communs.uContactForce.value = 0.55 * lisse(0.1, 0.13, p) * (0.45 + 0.55 * lisse(0.288, 0.306, p)) * (1 - lisse(0.345, 0.37, p))
    }

    // Le livre central
    pisteLivre(p, pose)
    const debout = lisse(0.345, 0.385, p) * (1 - lisse(0.5, 0.535, p))
    E.set(pose[3] + 0.015 * Math.sin(temps * 0.7) * debout, pose[4] + (0.05 * Math.sin(temps * 0.5) + px * 0.12) * debout, pose[5])
    Q.setFromEuler(E)
    P.set(pose[0], pose[1] + 0.03 * Math.sin(temps * 0.9) * debout, pose[2])
    // Il flotte un peu au-dessus du sol pendant que la pile se forme, puis se pose dans sa jaquette
    const souleve = 0.17 * (1 - lisse(0.288, 0.306, p))
    livre.uCorps.value.compose(P, Q, UNITE)
    P.y += souleve
    livre.uHeros.value.compose(P, Q, UNITE)
    // Entrée de la jaquette : elle arrive par la gauche, l'image vers nous, et se retourne sous le bloc
    const j = 1 - lourd(0.228, 0.294, p)
    if (j > 0) {
      E.set(-1.25 * Math.sin(j * Math.PI * 0.5), 0.5 * j, Math.PI * lisse(0, 1, j) * 0.9)
      M.makeTranslation(-5.2 * j, 1.75 * Math.sin(Math.min(1, j * 1.25) * Math.PI * 0.5), 1.1 * Math.sin(j * Math.PI)).multiply(R.makeRotationFromEuler(E))
      livre.uCorps.value.premultiply(M)
    }
    posture.pile = lisse(0.105, 0.262, p)
    posture.vrac = 1 - lisse(0.262, 0.292, p)
    posture.dos = lourd(0.298, 0.325, p)
    posture.plat = lourd(0.306, 0.342, p)
    posture.ouvert = lourd(0.648, 0.745, p)
    posture.rabat = lisse(0.7, 0.92, p)
    pisteEcart(p, un)
    posture.ecart = un[0]
    posture.temps = temps
    livre.maj(posture)
    const jaquetteVue = p > 0.226
    livre.jaquette.visible = livre.ombres[0].visible = jaquetteVue
    livre.pages.visible = livre.ombres[1].visible = p > 0.1
    communs.uFoyer.value.set(pose[0], pose[1], pose[2] - 0.62, entre(0.3, 0.9, lueur))

    // La nuée
    const nuee = p < 0.292
    feuilles.maillage.visible = feuilles.ombre.visible = nuee
    if (nuee) {
      const agite = Math.min(1, Math.abs(vitesse) * 1.5)
      vol.temps = temps
      vol.flux += dt * 0.03 * lisse(0.09, 0.14, p) * (1 - lisse(0.2, 0.235, p)) * (1 + 2 * agite)
      vol.tete = lisse(0.03, 0.15, p)
      vol.queue = lourd(0.185, 0.29, p)
      vol.pile = COUCHE + souleve + BLOC * posture.pile
      vol.chute = lisse(0.084, 0.128, p)
      vol.agitation = agite
      vol.haut = portrait
      feuilles.maj(vol)
    }

    // La ville de livres
    const villeVue = p > 0.4 && p < 0.86
    ville.maillage.visible = ville.ombre.visible = villeVue
    if (villeVue) ville.maj(p, temps)

    ombre.rendre(gl, cx, Math.max(cy - (p > 0.44 && p < 0.62 ? 0.5 : 0.6), 0.4), cz, demi, 0.93 * (1 - nuit))
  }

  return {
    racine,
    preparer,
    maj,
    liberer() {
      for (const o of [ombre, chambre, feuilles, livre, ville]) o.liberer()
      for (const t of [matieres, toile, blanche, noire]) t.dispose()
    },
  }
}
