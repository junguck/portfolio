import * as THREE from "three"
import { creerCommuns, SOLEIL, type Tier } from "./commun"
import { braise, heures } from "./couleurs"
import { creerDecor } from "./decor"
import { creerFlacon } from "./flacon"
import { creerFente, creerGerbe } from "./lumieres"
import { creerLiquide } from "./liquide"
import { Z_MUR } from "./nuanceurs"
import { borne, creerEtat, doux, lirePartition, passe, souple } from "./partition"

const TOUR = Math.PI * 2
const CHAMP = 30

export type Image = {
  gl: THREE.WebGLRenderer
  camera: THREE.PerspectiveCamera
  largeur: number
  hauteur: number
  dpr: number
  temps: number
  delta: number
  progress: number
  pointeur: THREE.Vector2
  vitesse: number
}

export function creerScene(tier: Tier) {
  const racine = new THREE.Group()
  const u = creerCommuns()
  const decor = creerDecor(u, tier)
  const flacon = creerFlacon(u, tier)
  const liquide = creerLiquide()
  const gerbe = creerGerbe(u, tier)
  const fente = creerFente(u)
  racine.add(decor.groupe, flacon.groupe, gerbe.groupe, fente.lame)
  flacon.groupe.rotation.order = "YXZ"

  const e = creerEtat()
  const vue = { enabled: true, fullWidth: 1, fullHeight: 1, offsetX: 0, offsetY: 0, width: 1, height: 1 }
  const ressort = { minute: 0, vm: 0, heure: 0, vh: 0, pret: false }
  const avant = { roulis: 0, x: 0, vx: 0, vitesse: 0, px: 0, py: 0, ruban: -9, paire: -1, ecran: 0 }
  const axe = new THREE.Vector3()
  const tangente = Math.tan(THREE.MathUtils.degToRad(CHAMP / 2))

  function maj(im: Image) {
    const { camera, largeur, hauteur, temps, delta, progress: p, pointeur, vitesse } = im
    lirePartition(p, e)
    const A = heures[e.a]
    const B = heures[e.b]
    const bas = largeur < 768

    // —— Couleurs de l'heure ——
    const m = passe(e.t, 0.12, 0.88)
    u.uTemps.value = temps
    u.uCentreA.value.copy(A.centre)
    u.uBordA.value.copy(A.bord)
    u.uCentreB.value.copy(B.centre)
    u.uBordB.value.copy(B.bord)
    u.uChiffreA.value.copy(A.chiffre)
    u.uChiffreB.value.copy(B.chiffre)
    u.uPieceHaut.value.lerpColors(A.centre, B.centre, m).multiplyScalar(0.92)
    u.uPieceBas.value.lerpColors(A.bord, B.bord, m).multiplyScalar(0.42)
    // À l'ouverture, c'est la lumière de la porte qui éclaire le verre.
    const porte = passe(e.ouverture, 0, 0.5)
    u.uPieceHaut.value.lerp(braise.clair, porte)
    u.uPieceBas.value.lerp(braise.vif, porte * 0.8)
    u.uLiquide.value.lerpColors(A.liquide, B.liquide, m)
    u.uDiffus.value.lerpColors(A.diffus, B.diffus, m)
    flacon.laque.uniforms.uBase.value.lerpColors(A.laque, B.laque, m)
    flacon.encre.uniforms.uBase.value.lerpColors(A.aiguille, B.aiguille, passe(e.t, 0.35, 0.8))
    flacon.metal.uniforms.uBase.value.lerpColors(A.metal, B.metal, m).multiplyScalar(0.42)
    flacon.metal.uniforms.uF0.value.lerpColors(A.metal, B.metal, m).multiplyScalar(0.85)

    // —— Flacon ——
    const calme = 1 - passe(p, 0.6, 0.655)
    const g = flacon.groupe
    g.position.set(0, Math.sin(temps * 0.8) * 0.018 * calme, 0)
    g.rotation.set(
      e.tangage - pointeur.y * 0.13 * calme + Math.sin(temps * 0.53) * 0.012 * calme,
      e.lacet + pointeur.x * 0.24 * calme + Math.sin(temps * 0.41) * 0.02 * calme,
      e.roulis + Math.sin(temps * 0.62) * 0.008 * calme,
    )

    // Les aiguilles suivent leur consigne avec un ressort : elles dépassent à peine, puis se posent.
    if (!ressort.pret || Math.abs(e.minute - ressort.minute) > 1.5) {
      ressort.minute = e.minute
      ressort.heure = e.heure
      ressort.vm = ressort.vh = 0
      ressort.pret = true
    }
    const pas = Math.min(delta, 0.05) / 4
    for (let i = 0; i < 4; i++) {
      ressort.vm += ((e.minute - ressort.minute) * 420 - ressort.vm * 27) * pas
      ressort.minute += ressort.vm * pas
      ressort.vh += ((e.heure - ressort.heure) * 420 - ressort.vh * 30) * pas
      ressort.heure += ressort.vh * pas
    }
    const am = ressort.minute * TOUR
    const ah = ressort.heure * TOUR
    flacon.minute.rotation.z = -am
    flacon.heure.rotation.z = -ah
    flacon.uAiguilles.value.set(Math.sin(am), Math.cos(am), Math.sin(ah), Math.cos(ah))

    // —— Caméra : le flacon reste cadré, le mur glisse derrière lui ——
    const rayon = bas ? Math.min(largeur * 0.3, hauteur * 0.148) : Math.min(hauteur * 0.285, largeur * 0.188)
    const distance = (hauteur / rayon / (2 * tangente)) * e.recul * (1 - 0.2 * passe(p, 0.7, 1))
    const demi = largeur / (2 * rayon)
    const cx = -0.5 * e.cote * (bas ? 0 : 1) + pointeur.x * 0.3 * calme
    const cy = 0.42 * calme + pointeur.y * 0.16 * calme
    camera.fov = CHAMP
    camera.near = 0.5
    camera.far = 60
    camera.position.set(cx, cy, distance)
    camera.rotation.set(0, 0, 0)
    const parUnite = 1 / (2 * tangente * distance)
    const cibleX = bas ? 0 : (largeur / hauteur > 2 ? 0.19 : 0.222) * e.cote
    const cibleY = (bas ? 0.24 * e.cote : 0) - e.baisse * (bas ? 0.35 : 1)
    vue.offsetX = -(cibleX + (cx * parUnite * hauteur) / largeur)
    vue.offsetY = cibleY + cy * parUnite
    camera.view = vue
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()

    const versMur = (distance - Z_MUR) / distance
    u.uBalai.value.set(e.bordFixe - g.rotation.z, e.balaye, cx - cx * versMur, cy + (g.position.y - cy) * versMur)
    const pixel = (2 * tangente * (distance - Z_MUR)) / (hauteur * im.dpr)
    u.uPixel.value.set(pixel, Math.max(0, Math.log2((pixel * decor.taille) / (2 * u.uCadreChiffres.value))))

    // —— Chiffres : une colonne qui défile sur grand écran, une ligne sur téléphone ——
    for (let i = 0; i < heures.length; i++) {
      const s = e.ruban - i
      const loin = Math.abs(s) < 1.02
      const biais = i === 0 || i === 2 ? 0.1 : 0
      if (bas) decor.uBlocs.value[i].set(-s * 4.4, (i === 2 ? 0.3 : 0.1) * e.cote, biais - s * 0.12, loin ? 1 : 0)
      else decor.uBlocs.value[i].set(-s * s * s * 0.5, s * 5.1 + (i === 2 ? 0.34 : 0), biais + s * 0.24, loin ? 1 : 0)
    }
    decor.uPaire.value.set(e.a, e.b)

    // —— Ombre et caustique ——
    const portee = (g.position.z - Z_MUR) / -SOLEIL.z
    u.uOmbre.value.set(
      g.position.x + SOLEIL.x * portee,
      g.position.y + SOLEIL.y * portee,
      Math.cos(g.rotation.z),
      Math.sin(g.rotation.z),
    )
    u.uCadreCaustique.value.set(u.uOmbre.value.x, u.uOmbre.value.y, 2.3)

    // —— Liquide ——
    const dt = Math.max(delta, 1 / 240)
    const vr = borne((g.rotation.z - avant.roulis) / dt, -8, 8)
    const x = cibleX * 6
    const vx = (x - avant.x) / dt
    const ax = borne((vx - avant.vx) / dt, -60, 60)
    const av = borne((vitesse - avant.vitesse) / dt, -20, 20)
    const ppx = borne((pointeur.x - avant.px) / dt, -6, 6)
    const ppy = borne((pointeur.y - avant.py) / dt, -6, 6)
    avant.roulis = g.rotation.z
    avant.x = x
    avant.vx = vx
    avant.vitesse = vitesse
    avant.px = pointeur.x
    avant.py = pointeur.y
    liquide.avancer(
      Math.min(delta, 0.05),
      -ax * 0.012 + vitesse * 0.5 + ppx * 0.12 + Math.sin(temps * 1.3) * 0.05,
      av * 0.03 + ppy * 0.12 + Math.sin(temps * 0.9) * 0.05,
      -vr * 0.22,
      av * 0.02,
    )
    u.uNiveau.value.set(0.13, borne(liquide.pente.x, -0.42, 0.42), 0.16 + liquide.profondeur.x)
    u.uOndes.value.set(liquide.creux.x, liquide.cran.x, 0.0022 + 0.014 * liquide.agitation, temps)

    // —— 20:27 : le bouchon saute, la gerbe part du col ——
    const b = e.bouchon
    const vol = Math.pow(b, 1.25) * 4.6
    const vrille = -2.6 * b
    for (const { enveloppe } of flacon.cotes) {
      enveloppe.position.set(1.37 * Math.sin(vrille) + b * 0.9, 1.37 * (1 - Math.cos(vrille)) + vol, b * 0.6)
      enveloppe.rotation.z = vrille
    }
    axe.set(0, 1, 0).applyEuler(g.rotation)
    gerbe.uAxe.value.copy(axe)
    const vacille = 0.93 + 0.07 * Math.sin(temps * 31) * Math.sin(temps * 17.3)
    u.uEclat.value.set(
      g.position.x + axe.x * 1.2,
      g.position.y + axe.y * 1.2,
      g.position.z + axe.z * 1.2,
      e.gerbe * vacille,
    )
    gerbe.groupe.visible = e.gerbe > 0.001

    // —— Minuit : le trait s'allume, coupe l'image, et tout s'ouvre ——
    const o = e.ouverture
    const ouvert = o > 0
    const feu = e.braise * e.braise
    flacon.encre.uniforms.uFeu.value.copy(braise.coeur).multiplyScalar(feu * 0.9)
    const consume = e.fente > 0.45
    flacon.heure.visible = flacon.minute.visible = flacon.moyeu.visible = !consume
    for (const lot of flacon.index) lot.count = consume ? 5 : 6
    flacon.entier.visible = !ouvert
    decor.montrerLueur(ouvert)
    u.uPorte.value.set(e.fente, 1.95 * souple(o), Math.max(4.2, demi * 1.32), e.fente * (1 - 0.35 * o))
    u.uCle.value.set(0.42 * (1 - o), 0.42 * (1 - o), b)

    const ecart = demi * (0.68 * doux(Math.min(1, o * 1.08)) + 0.85 * passe(p, 0.8, 0.98))
    const angle = 0.95 * doux(o)
    flacon.cotes.forEach(({ cote }, i) => {
      const s = i === 0 ? -1 : 1
      flacon.moities[i].visible = ouvert
      cote.position.set(s * ecart, 0, 0.9 * o)
      cote.rotation.y = s * angle
    })

    const haut = 0.75 + 6.5 * Math.pow(e.fente, 1.6)
    fente.lame.visible = e.braise > 0 && o < 0.6
    fente.uLame.value.set(-7 * Math.pow(e.fente, 1.6), haut, feu * (1 - passe(o, 0.05, 0.5)), 0.014 + 0.016 * e.fente)
  }

  return {
    racine,
    maj(im: Image) {
      maj(im)
      if (Math.abs(e.ruban - avant.ruban) > 1e-5 || avant.paire !== e.a || avant.ecran !== im.largeur) {
        avant.paire = e.a
        avant.ruban = e.ruban
        avant.ecran = im.largeur
        // Nuanceur encore en préparation : on redemandera à l'image suivante.
        if (!decor.dessinerCarte(im.gl, im.camera)) avant.ecran = -1
      }
      if (e.ouverture < 1) flacon.dessinerCaustique(im.gl, im.camera)
    },
    liberer() {
      decor.liberer()
      flacon.liberer()
      gerbe.liberer()
      fente.liberer()
    },
  }
}
