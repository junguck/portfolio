import * as THREE from "three"
import { media, mediaUrl } from "../../data/media"
import { lumiere } from "../../lib/lumiere"
import { Ressort, lisse, melange, progres, serrer, suivre, vider, type Contenu } from "../outils/moteur"
import { affiches } from "../textes"
import * as nuances from "./nuances"

const FOV = 28
const SOL = -0.58
const HAUT = 0.56

type Feuille = {
  index: number
  l: number
  h: number
  s: number
  apres: number
  groupe: THREE.Group
  feuille: THREE.Mesh
  accroche: THREE.Group
  u: Record<string, THREE.IUniform>
  avance: number
  survol: number
  texture: THREE.Texture | null
  demande: boolean
}

export type MurAffiches = Contenu & {
  progresDe(index: number): number
  /** Déplacement sur le mur (en pixels) → part du défilement. */
  part(pixels: number): number
  ouvrir(index: number | null, cadre: (() => DOMRect | null) | null): void
  viser(x: number, y: number): number | null
  pointeur(x: number, y: number): void
}

type Retours = { siIndex: (i: number) => void; siPosee: (i: number) => void }

const couleurMur = () => {
  const [r, v, b] = getComputedStyle(document.documentElement).getPropertyValue("--mur").trim().split(/\s+/).map(Number)
  return new THREE.Vector3(r / 255, v / 255, b / 255)
}

async function charger(url: string) {
  const reponse = await fetch(url)
  const image = await createImageBitmap(await reponse.blob(), { imageOrientation: "flipY" })
  const texture = new THREE.Texture(image)
  texture.flipY = false
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.needsUpdate = true
  return texture
}

/** Un mot de la hauteur d'une affiche, en lettres du site. */
async function peindre(mot: string, hauteur: number) {
  const police = `900 640px "Anybody Variable"`
  await document.fonts.load(`900 ultra-condensed 640px "Anybody Variable"`, mot)
  const toile = document.createElement("canvas")
  const c = toile.getContext("2d")!
  const regler = () => {
    c.font = police
    c.fontStretch = "ultra-condensed"
  }
  regler()
  const mesure = c.measureText(mot)
  const haut = Math.ceil(mesure.actualBoundingBoxAscent)
  toile.width = Math.ceil(mesure.width) + 16
  toile.height = haut + 16
  regler()
  c.fillStyle = "#fff"
  c.fillText(mot, 8, haut + 8)
  const texture = new THREE.CanvasTexture(toile)
  texture.anisotropy = 8
  return { texture, l: (hauteur * toile.width) / toile.height }
}

export const creerMur =
  (section: HTMLElement, { siIndex, siPosee }: Retours) =>
  (rendu: THREE.WebGLRenderer, conteneur: HTMLElement, leger: boolean): MurAffiches => {
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 20)
    const etroit = conteneur.clientWidth < 700
    const RAYON = etroit ? 1.5 : 2.25
    const jeu = etroit ? 0.09 : 0.17
    const tangente = Math.tan((FOV * Math.PI) / 360)

    const commun = {
      uMur: { value: couleurMur() },
      uNuit: { value: lumiere() === "nuit" ? 1 : 0 },
      uEfface: { value: 0 },
      uEcran: { value: new THREE.Vector2(1, 1) },
      uTemps: { value: 0 },
      uSol: { value: SOL },
      uRayon: { value: RAYON },
      uPli: { value: 0 },
    }

    // Le mur et le sol
    const mur = new THREE.Mesh(
      new THREE.CylinderGeometry(RAYON, RAYON, 5, 128, 1, true, Math.PI / 2, Math.PI),
      new THREE.ShaderMaterial({ uniforms: commun, vertexShader: nuances.murVs, fragmentShader: nuances.murFs, side: THREE.DoubleSide }),
    )
    mur.position.set(0, SOL + 2.5, RAYON)
    const sol = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 9),
      new THREE.ShaderMaterial({ uniforms: commun, vertexShader: nuances.solVs, fragmentShader: nuances.solFs }),
    )
    sol.rotation.x = -Math.PI / 2
    sol.position.set(0, SOL, 4.4 - 0.05)
    scene.add(mur, sol)

    // Le rail et les pinces
    const metal = new THREE.ShaderMaterial({
      uniforms: { ...commun },
      vertexShader: /* glsl */ `varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `uniform vec3 uMur; uniform float uEfface; varying vec3 vN;
        void main(){ float l = max(dot(normalize(vN), normalize(vec3(-.2, .8, .6))), 0.);
        gl_FragColor = vec4(mix(vec3(.055) + .2 * pow(l, 3.) + .5 * pow(l, 40.), uMur, uEfface * .95), 1.); }`,
    })
    const arc = new THREE.ArcCurve(0, 0, RAYON - 0.02, -Math.PI, 0, false)
    const points = arc.getPoints(96).map((p) => new THREE.Vector3(p.x, HAUT + 0.045, RAYON + p.y))
    const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 96, 0.0045, 8), metal)
    scene.add(rail)
    const profil = new THREE.Shape([
      new THREE.Vector2(-0.022, -0.02), new THREE.Vector2(0.022, -0.02), new THREE.Vector2(0.014, 0.018), new THREE.Vector2(-0.014, 0.018),
    ])
    const pince = new THREE.ExtrudeGeometry(profil, { depth: 0.012, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 })
    const anneau = new THREE.TorusGeometry(0.017, 0.0028, 6, 20)
    anneau.translate(0, 0.035, 0.012)

    // Les mots et les feuilles, dans l'ordre du parcours
    const feuilles: Feuille[] = []
    const mots: { u: Record<string, THREE.IUniform>; l: number; s: number; apres: number; mesh: THREE.Mesh }[] = []
    const vide = new THREE.DataTexture(new Uint8Array([255, 255, 255, 0]), 1, 1)
    vide.needsUpdate = true
    // Ordre du parcours : les places se recalculent quand la largeur réelle des mots est connue
    const suite: { l: number; s: number; apres: number }[] = []
    const HAUT_MOT = etroit ? 0.265 : 0.86
    let debut = 0
    let fin = 1
    const placer = () => {
      let curseur = 0
      for (const element of suite) {
        element.s = curseur + element.l / 2
        curseur += element.l + element.apres
      }
      debut = suite[0].s
      fin = suite[suite.length - 1].s
    }

    const ajouterMot = (mot: string, rapport: number, couleur: () => THREE.Vector3) => {
      const u = { ...commun, uImage: { value: vide as THREE.Texture }, uCouleur: { value: couleur() }, uS: { value: 0 } }
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1, 64, 1),
        new THREE.ShaderMaterial({ uniforms: u, vertexShader: nuances.motVs, fragmentShader: nuances.motFs, transparent: true, depthWrite: false }),
      )
      mesh.frustumCulled = false
      mesh.renderOrder = 1
      mesh.visible = false
      scene.add(mesh)
      const place = { u, s: 0, l: HAUT_MOT * rapport, apres: jeu * 1.2, mesh }
      mots.push(place)
      suite.push(place)
      void peindre(mot, HAUT_MOT).then(({ texture, l }) => {
        if (fini) return texture.dispose()
        u.uImage.value = texture
        mesh.geometry.dispose()
        mesh.geometry = new THREE.PlaneGeometry(l, HAUT_MOT, 64, 1).translate(0, HAUT - 0.5, 0)
        place.l = l
        placer()
        mesh.visible = true
      })
    }

    let fini = false
    affiches.forEach((affiche, index) => {
      if (index === 0) ajouterMot("Essenza", 2.6, () => couleurMur().x > 0.5 ? new THREE.Vector3(0.067, 0.067, 0.067) : new THREE.Vector3(0.945, 0.937, 0.925))
      if (affiche.serie === "Shun" && affiches[index - 1].serie !== "Shun") ajouterMot("Shun", 1.6, () => new THREE.Vector3(1, 0.318, 0.078))
      const fiche = media[affiche.id]
      const rapport = fiche ? fiche.w / fiche.h : 0.5625
      const h = rapport > 1 ? (etroit ? 0.6 / rapport : 0.76) : 1
      const l = h * rapport
      const u = {
        ...commun,
        uImage: { value: vide as THREE.Texture },
        uAttente: { value: new THREE.Vector3() },
        uPret: { value: 0 },
        uDim: { value: new THREE.Vector2(l, h) },
        uAvance: { value: 0 },
        uSurvol: { value: 0 },
        uGraine: { value: index * 1.7 },
        uMiroir: { value: 0 },
      }
      const attente = new THREE.Color().setStyle(fiche?.c ?? "#888", THREE.LinearSRGBColorSpace)
      u.uAttente.value.set(attente.r, attente.g, attente.b)
      const plan = new THREE.PlaneGeometry(l, h, 18, 30).translate(0, -h / 2, 0)
      const matiere = (uniforms: Record<string, THREE.IUniform>) =>
        new THREE.ShaderMaterial({ uniforms, vertexShader: nuances.feuilleVs, fragmentShader: nuances.feuilleFs, side: THREE.DoubleSide, transparent: true })
      const feuille = new THREE.Mesh(plan, matiere(u))
      feuille.renderOrder = 4
      feuille.userData.index = index
      const reflet = new THREE.Mesh(plan, matiere({ ...u, uMiroir: { value: 1 } }))
      reflet.renderOrder = 2
      ;(reflet.material as THREE.ShaderMaterial).depthTest = false
      ;(reflet.material as THREE.ShaderMaterial).depthWrite = false
      const ombre = new THREE.Mesh(
        new THREE.PlaneGeometry(l + 0.5, h + 0.45, 12, 1).translate(0, -h / 2 - 0.08, 0),
        new THREE.ShaderMaterial({ uniforms: u, vertexShader: nuances.ombreVs, fragmentShader: nuances.ombreFs, transparent: true, depthWrite: false }),
      )
      ombre.renderOrder = 3
      const groupe = new THREE.Group()
      groupe.add(feuille, reflet)
      const accroche = new THREE.Group()
      accroche.add(ombre)
      for (const cote of [-1, 1]) {
        const p = new THREE.Group()
        p.position.set(cote * l * 0.36, 0, 0.012 + (l * 0.36) ** 2 / 2 / RAYON)
        p.rotation.y = -cote * l * 0.36 / RAYON
        const [a, b] = [new THREE.Mesh(pince, metal), new THREE.Mesh(anneau, metal)]
        a.renderOrder = b.renderOrder = 5
        p.add(a, b)
        accroche.add(p)
      }
      for (const m of [feuille, reflet, ombre]) m.frustumCulled = false
      scene.add(groupe, accroche)
      const place: Feuille = { index, l, h, s: 0, apres: jeu, groupe, feuille, accroche, u, avance: 0, survol: 0, texture: null, demande: false }
      feuilles.push(place)
      suite.push(place)
    })

    placer()
    /** Sur téléphone, le mur s'attarde devant chaque affiche. */
    const ouRetour = (p: number) => {
      const s = debut + p * (fin - debut)
      if (!etroit) return s
      const i = suite.findLastIndex((e) => e.s <= s)
      const [a, b] = [suite[i], suite[i + 1]]
      if (!a || !b) return s
      const t = (s - a.s) / (b.s - a.s)
      return melange(s, melange(a.s, b.s, lisse(0.12, 0.88, t)), 0.9)
    }
    let largeur = 1
    let hauteur = 1
    let vueH = 1.6
    let distance = 3
    let position = ouRetour(progres(section))
    let courant = -1
    let ouverte: number | null = null
    let cadre: (() => DOMRect | null) | null = null
    let posee = -1
    let survolee: number | null = null
    const pli = new Ressort(0, 52, 6.4)
    const souris = new THREE.Vector2()
    const oeil = new THREE.Vector2()
    const rayon = new THREE.Raycaster()
    const cibleMur = couleurMur()

    let enCours = 0
    const gererTextures = () => {
      const portee = leger ? 1.6 : 2.6
      for (const f of feuilles) {
        const loin = Math.abs(f.s - position)
        if (f.texture && loin > portee * 2.1 && f.avance === 0) {
          f.texture.dispose()
          f.texture = null
          f.u.uImage.value = vide
          f.u.uPret.value = 0
          f.demande = false
        } else if (!f.demande && loin < portee && enCours < 2) {
          f.demande = true
          enCours++
          charger(mediaUrl(affiches[f.index].id, 960))
            .then((texture) => {
              if (fini) return texture.dispose()
              texture.anisotropy = leger ? 4 : 8
              rendu.initTexture(texture)
              const source = texture.image as ImageBitmap
              source.close()
              f.texture = texture
              f.u.uImage.value = texture
            })
            .catch(() => undefined)
            .finally(() => enCours--)
        }
      }
    }

    const poser = (f: Feuille, dt: number) => {
      const a = (f.s - position) / RAYON
      const but = ouverte === f.index ? 1 : 0
      f.avance = but ? Math.min(1, f.avance + dt / 0.95) : Math.max(0, f.avance - dt / 0.8)
      const cache = Math.abs(a) > 1.25 && f.avance === 0
      f.groupe.visible = f.accroche.visible = !cache
      if (cache) return
      const e = f.avance < 0.5 ? 4 * f.avance ** 3 : 1 - (-2 * f.avance + 2) ** 3 / 2
      const [x, z] = [RAYON * Math.sin(a), RAYON - RAYON * Math.cos(a)]
      f.accroche.position.set(x, HAUT, z)
      f.accroche.rotation.y = -a
      f.groupe.position.set(x, HAUT, z)
      f.groupe.rotation.set(0, -a, 0)
      f.groupe.scale.setScalar(1)
      const r = f.avance > 0 ? cadre?.() : null
      if (r) dernierCadre.copy(cadreMonde(r, f.h))
      if (f.avance > 0) {
        f.groupe.position.lerp(but3.set(dernierCadre.x, dernierCadre.y, dernierCadre.z), e)
        f.groupe.rotation.set(0, -a * (1 - e), Math.sin(e * Math.PI) * 0.07 * (a > 0 ? 1 : -1))
        f.groupe.scale.setScalar(melange(1, dernierCadre.w, e))
      }
      f.feuille.renderOrder = f.avance > 0 ? 8 : 4
      f.survol = suivre(f.survol, survolee === f.index && ouverte === null ? 1 : 0, 9, dt)
      f.u.uSurvol.value = f.survol
      f.u.uAvance.value = e
      if (f.texture) f.u.uPret.value = suivre(f.u.uPret.value as number, 1, 7, dt)
      if (f.avance === 1 && posee !== f.index) {
        posee = f.index
        siPosee(f.index)
      }
    }
    const but3 = new THREE.Vector3()
    const dernierCadre = new THREE.Vector4(0, 0, 1, 1)
    const cadreMonde = (r: DOMRect, h: number) => {
      const d = distance * 0.55
      const base = conteneur.getBoundingClientRect()
      const parPixel = (2 * tangente * d) / hauteur
      const echelle = (r.height * parPixel) / h
      const x = (r.left - base.left + r.width / 2 - largeur / 2) * parPixel
      const y = camera.position.y - (r.top - base.top - hauteur / 2) * parPixel
      return new THREE.Vector4(x, y, distance - d, echelle)
    }

    return {
      taille(l, h) {
        largeur = l
        hauteur = h
        const part = Math.min(etroit ? 0.56 : 0.62, (l * 0.74) / 0.5625 / h)
        vueH = 1 / part
        distance = vueH / 2 / tangente
        camera.aspect = l / h
        camera.position.set(0, etroit ? -0.13 : -0.1, distance)
        camera.updateProjectionMatrix()
        rendu.getDrawingBufferSize(commun.uEcran.value)
      },
      image(temps, dt) {
        commun.uTemps.value = temps
        const nuit = lumiere() === "nuit" ? 1 : 0
        if (Math.abs(commun.uNuit.value - nuit) > 0.5 || cibleMur.x === 0) cibleMur.copy(couleurMur())
        commun.uNuit.value = suivre(commun.uNuit.value, nuit, 5, dt)
        commun.uMur.value.lerp(cibleMur, 1 - Math.exp(-7 * dt))
        const encre = nuit ? 0.94 : 0.067
        const c = mots[0].u.uCouleur.value as THREE.Vector3
        c.setScalar(suivre(c.x, encre, 7, dt))

        const avant = position
        position = suivre(position, ouRetour(progres(section)), 15, dt)
        const vitesse = (position - avant) / Math.max(dt, 0.001)
        commun.uPli.value = serrer(pli.vers(serrer(vitesse * 0.32, -0.9, 0.9), dt), -1.1, 1.1)
        const efface = ouverte === null ? 0 : 1
        commun.uEfface.value = suivre(commun.uEfface.value, efface, 5, dt)
        oeil.lerp(souris, 1 - Math.exp(-4 * dt))
        const calme = 1 - lisse(0, 0.4, commun.uEfface.value)
        camera.position.x = oeil.x * 0.07 * calme

        let proche = 0
        for (const f of feuilles) {
          poser(f, dt)
          if (Math.abs(f.s - position) < Math.abs(feuilles[proche].s - position)) proche = f.index
        }
        for (const m of mots) m.u.uS.value = m.s - position
        if (proche !== courant) {
          courant = proche
          siIndex(proche)
        }
        gererTextures()
        rendu.render(scene, camera)
      },
      progresDe: (i) => serrer((feuilles[i].s - debut) / (fin - debut)),
      part: (pixels) => (pixels * vueH) / hauteur / (fin - debut),
      ouvrir(index, source) {
        ouverte = index
        cadre = source
        posee = -1
      },
      viser(x, y) {
        if (ouverte !== null) return null
        rayon.setFromCamera(new THREE.Vector2((x / largeur) * 2 - 1, 1 - (y / hauteur) * 2), camera)
        const touche = rayon.intersectObjects(feuilles.filter((f) => f.groupe.visible).map((f) => f.feuille))[0]
        survolee = touche ? (touche.object.userData.index as number) : null
        return survolee
      },
      pointeur(x, y) {
        souris.set((x / largeur) * 2 - 1, (y / hauteur) * 2 - 1)
      },
      liberer() {
        fini = true
        for (const f of feuilles) f.texture?.dispose()
        for (const m of mots) (m.u.uImage.value as THREE.Texture).dispose()
        vide.dispose()
        vider(scene)
      },
    }
  }
