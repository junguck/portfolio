import * as THREE from "three"
import { formeArche } from "../../ui/volumes"
import { Ressort, lisse, melange, progres, serrer, suivre, vider, type Contenu } from "../outils/moteur"
import { personnages } from "../textes"
import { decors, decouper } from "./papier"

const FOV = 34
const PAS = 2.95
const LARGE = 1.62
const HAUT = 2.72
/** Lampe derrière chaque porte : elle projette l'arche et le personnage sur le sol. */
const LAMPE = new THREE.Vector3(0, 3.55, -2.7)

type Contours = Record<string, { r: number; p: number[] }>
type Pantin = { vues: THREE.Mesh[]; ombres: THREE.Mesh[]; pivot: THREE.Group; vue: number; vers: number; tour: number; montee: Ressort; saut: number; x: number }
type Acte = {
  x: number
  groupe: THREE.Group
  battant: THREE.Group
  ouverture: Ressort
  couches: { mesh: THREE.Mesh; ressort: Ressort; z: number }[]
  pantins: Pantin[]
  lumiere: THREE.ShaderMaterial
  charge: boolean
}

export type SceneTheatre = Contenu & {
  tourner(): void
  touche(x: number, y: number): boolean
  pointeur(x: number, y: number): void
}

const DISTRIBUTION: Record<string, { nom: string; vues: number; h: number; x: number; z: number }[]> = {
  maya: [{ nom: "maya", vues: 3, h: 1.86, x: 0, z: 0.24 }],
  kevin: [{ nom: "kevin", vues: 3, h: 1.88, x: 0, z: 0.24 }],
  papa: [{ nom: "papa", vues: 3, h: 2.26, x: 0, z: 0.24 }],
  maman: [{ nom: "maman", vues: 3, h: 2.16, x: 0, z: 0.24 }],
  voleur: [{ nom: "voleur", vues: 3, h: 2.18, x: 0, z: 0.24 }],
  duo: [{ nom: "manioc", vues: 2, h: 1.96, x: -0.37, z: 0.2 }, { nom: "arachide", vues: 1, h: 1.6, x: 0.42, z: 0.34 }],
}

/** Aplatit une forme verticale sur le sol, depuis la lampe. */
const projection = () => {
  const { x, y, z } = LAMPE
  return new THREE.Matrix4().set(y, -x, 0, 0, 0, 0, 0, 0, 0, -z, y, 0, 0, -1, 0, y)
}

export const creerTheatre =
  (section: HTMLElement, contours: Contours, siActe: (i: number) => void) =>
  (rendu: THREE.WebGLRenderer, _conteneur: HTMLElement, leger: boolean): SceneTheatre => {
    rendu.shadowMap.enabled = true
    rendu.shadowMap.type = THREE.PCFShadowMap
    const base = `${import.meta.env.BASE_URL}atelier/theatre/`
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60)
    const NOIR = new THREE.Color("#0c0c0d")
    let fini = false

    scene.add(new THREE.HemisphereLight("#ffffff", "#ffdcb8", 1.35))
    const cle = new THREE.DirectionalLight("#fff4e2", 2.25)
    cle.castShadow = true
    cle.shadow.mapSize.setScalar(leger ? 1024 : 2048)
    cle.shadow.bias = -0.0006
    cle.shadow.normalBias = 0.012
    cle.shadow.radius = 3
    Object.assign(cle.shadow.camera, { left: -1.7, right: 1.7, top: 3.2, bottom: -2.4, near: 0.5, far: 12 })
    scene.add(cle, cle.target)

    const noir = new THREE.MeshBasicMaterial({ color: NOIR })
    const papier = new THREE.MeshLambertMaterial({ vertexColors: true })
    const tranche = new THREE.MeshLambertMaterial({ color: "#fbf3e4" })
    const projeter = projection()

    const sol = new THREE.Mesh(new THREE.PlaneGeometry(60, 24), noir)
    sol.rotation.x = -Math.PI / 2
    sol.position.set(PAS * 2.5, -0.004, 12)
    scene.add(sol)

    const arche = formeArche(LARGE, HAUT, 40)
    const contourArche = arche.getPoints()
    const chargeur = new THREE.TextureLoader()

    const creerPantin = (nom: string, vues: number, h: number, x: number, z: number, groupe: THREE.Group): Pantin => {
      const pivot = new THREE.Group()
      pivot.position.set(x, 0, z)
      groupe.add(pivot)
      const meshes: THREE.Mesh[] = []
      const ombres: THREE.Mesh[] = []
      for (let v = 0; v < vues; v++) {
        const c = contours[`${nom}-${v}`]
        const l = h * c.r
        const s = new THREE.Shape(Array.from({ length: c.p.length / 2 }, (_, i) => new THREE.Vector2((c.p[i * 2] - 0.5) * l, c.p[i * 2 + 1] * h)))
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: false })
        const uv = g.attributes.uv
        const pos = g.attributes.position
        for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / l + 0.5, pos.getY(i) / h)
        const face = new THREE.MeshLambertMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.16 })
        chargeur.load(`${base}${nom}-${v}.avif`, (t) => {
          if (fini) return t.dispose()
          t.colorSpace = THREE.SRGBColorSpace
          t.anisotropy = 8
          face.map = face.emissiveMap = t
          face.needsUpdate = true
        })
        const m = new THREE.Mesh(g, [face, tranche])
        m.castShadow = m.receiveShadow = true
        m.visible = v === 0
        pivot.add(m)
        meshes.push(m)
        // Ombre portée exacte sur le sol, vers le public
        const o = new THREE.Mesh(new THREE.ShapeGeometry(s), noir)
        o.matrixAutoUpdate = false
        o.frustumCulled = false
        o.renderOrder = 3
        o.visible = v === 0
        groupe.add(o)
        ombres.push(o)
      }
      return { vues: meshes, ombres, pivot, vue: 0, vers: 0, tour: 1, montee: new Ressort(0, 90, 10.5), saut: 0, x }
    }

    const ombreMat = new THREE.MeshBasicMaterial({ color: NOIR, side: THREE.DoubleSide, transparent: true, depthWrite: false, opacity: 0.94 })

    const actes: Acte[] = personnages.map((p, i) => {
      const x = i * PAS
      const groupe = new THREE.Group()
      groupe.position.x = x
      scene.add(groupe)
      const teinte = new THREE.Color(p.couleur)
      const decor = decors[p.cle]

      // Le mur noir, percé de l'arche ; l'épaisseur prend la couleur de la pièce
      const pan = new THREE.Shape()
      const demi = PAS / 2 + 0.001
      pan.moveTo(-demi, -0.01)
      for (const q of contourArche) pan.lineTo(q.x, q.y <= 0 ? -0.01 : q.y)
      pan.lineTo(demi, -0.01)
      pan.lineTo(demi, 9)
      pan.lineTo(-demi, 9)
      pan.closePath()
      const mur = new THREE.Mesh(new THREE.ExtrudeGeometry(pan, { depth: 0.16, bevelEnabled: false }).translate(0, 0, -0.16), [noir, new THREE.MeshLambertMaterial({ color: teinte, emissive: teinte, emissiveIntensity: 0.35 })])
      groupe.add(mur)

      // Le fond, dégradé et toujours lumineux
      const fond = new THREE.PlaneGeometry(PAS, 3.2)
      const [haut, bas] = [new THREE.Color(decor.haut), new THREE.Color(decor.bas)]
      fond.setAttribute("color", new THREE.Float32BufferAttribute([...haut.toArray(), ...haut.toArray(), ...bas.toArray(), ...bas.toArray()], 3))
      const ciel = new THREE.Mesh(fond, new THREE.MeshBasicMaterial({ vertexColors: true }))
      ciel.position.set(0, 1.6, -1.72)
      const plancher = new THREE.Mesh(new THREE.PlaneGeometry(PAS, 1.72), new THREE.MeshLambertMaterial({ color: decor.sol }))
      plancher.rotation.x = -Math.PI / 2
      plancher.position.z = -0.86
      plancher.receiveShadow = true
      const cloison = new THREE.MeshBasicMaterial({ color: new THREE.Color(decor.haut).multiplyScalar(0.8), side: THREE.DoubleSide })
      for (const c of [-1, 1]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 3.2), cloison)
        m.rotation.y = Math.PI / 2
        m.position.set(c * 1.275, 1.6, -0.86)
        groupe.add(m)
      }
      groupe.add(ciel, plancher)

      const couches = decor.couches.map(({ pieces, z }, rang) => {
        const mesh = new THREE.Mesh(decouper(pieces), papier)
        mesh.position.z = z
        mesh.castShadow = mesh.receiveShadow = true
        groupe.add(mesh)
        return { mesh, z, ressort: new Ressort(0, 70 - rang * 6, 10) }
      })

      // Le battant : la porte du logo, avec sa poignée percée
      const porte = new THREE.Shape(contourArche.map((q) => new THREE.Vector2(q.x + LARGE / 2 + (q.x > 0 ? -0.012 : 0), Math.max(0.012, q.y - 0.008))))
      const trou = new THREE.Path()
      trou.absarc(LARGE * 0.86, HAUT * 0.42, 0.045, 0, Math.PI * 2, true)
      porte.holes.push(trou)
      const envers = new THREE.MeshLambertMaterial({ color: teinte, emissive: teinte, emissiveIntensity: 0.3 })
      const battant = new THREE.Group()
      battant.position.set(-LARGE / 2, 0, 0)
      const feuille = new THREE.Mesh(new THREE.ExtrudeGeometry(porte, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.05), [new THREE.MeshBasicMaterial({ color: "#121213" }), envers])
      const dos = new THREE.Mesh(new THREE.ShapeGeometry(porte, 40), envers)
      dos.position.z = -0.051
      dos.rotation.y = 0
      envers.side = THREE.DoubleSide
      battant.add(feuille, dos)
      groupe.add(battant)

      // La lumière qui sort de la porte
      const lumiere = new THREE.ShaderMaterial({
        uniforms: { uCouleur: { value: new THREE.Color(decor.haut).lerp(new THREE.Color("#ffffff"), 0.12) }, uForce: { value: 0 } },
        vertexShader: /* glsl */ `varying vec3 vM; void main(){ vec4 m = modelMatrix * vec4(position, 1.); vM = m.xyz / m.w; gl_Position = projectionMatrix * viewMatrix * m; }`,
        fragmentShader: /* glsl */ `uniform vec3 uCouleur; uniform float uForce; varying vec3 vM;
          void main(){ gl_FragColor = vec4(uCouleur, uForce * exp(-max(vM.z, 0.) * .52)); 
          #include <colorspace_fragment>
          }`,
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
      })
      const flaque = new THREE.Mesh(new THREE.ShapeGeometry(arche, 40), lumiere)
      flaque.matrixAutoUpdate = false
      flaque.matrix.makeTranslation(0, 0.004, 0).multiply(projeter)
      flaque.frustumCulled = false
      flaque.renderOrder = 2
      groupe.add(flaque)

      const pantins = DISTRIBUTION[p.cle].map((d) => creerPantin(d.nom, d.vues, d.h, d.x, d.z, groupe))
      for (const pantin of pantins) for (const o of pantin.ombres) o.material = ombreMat
      return { x, groupe, battant, ouverture: new Ressort(0, 34, 9), couches, pantins, lumiere, charge: true }
    })

    let largeur = 1
    let hauteur = 1
    let etroit = false
    let u = -1
    let courant = -1
    const souris = new THREE.Vector2()
    const oeil = new THREE.Vector2()
    const rayon = new THREE.Raycaster()
    const matrice = new THREE.Matrix4()
    const milieu = PAS * 2.5

    /** Cadrage : plan large au début et à la fin, plan serré sur chaque porte. */
    const plan = (i: number) => {
      const aspect = largeur / hauteur
      const t = Math.tan((FOV * Math.PI) / 360)
      if (i <= 0 || i >= 7) {
        const large = etroit ? PAS * (i <= 0 ? 1.5 : 2) : PAS * 5 + LARGE + (i <= 0 ? 1.2 : 2.9)
        const d = Math.min(large / aspect / 2 / t, etroit ? 16 : 24)
        const h = 2 * d * t
        // Le sol se pose au bas de l'écran
        return { x: etroit ? (i <= 0 ? 0 : PAS * 4.5) : milieu - (i <= 0 ? 0 : 0.35), y: 0.62 + h * (etroit ? 0.2 : 0.17), z: d, dx: 0, dy: 0 }
      }
      const vue = etroit ? Math.max(3.05 / aspect / 1.55, 4.7) : 3.42
      return { x: (i - 1) * PAS, y: 1.32, z: vue / 2 / t, dx: etroit ? 0 : 0.185, dy: etroit ? 0.165 : 0.015 }
    }

    const animerPantin = (p: Pantin, debout: boolean, temps: number, dt: number, rang: number) => {
      const y = p.montee.vers(debout ? 1 : 0, dt)
      p.tour = Math.min(1, p.tour + dt / 0.62)
      if (p.tour >= 0.5) p.vue = p.vers
      p.saut = suivre(p.saut, 0, 5, dt)
      const e = p.tour * p.tour * (3 - 2 * p.tour)
      const angle = e < 0.5 ? e * Math.PI : (e - 1) * Math.PI
      p.pivot.position.y = Math.min(0, (y - 1) * 2.7) + Math.sin(p.tour * Math.PI) * 0.1
      p.pivot.rotation.set(0, angle + Math.sin(temps * 0.6 + rang) * 0.05, (y - 1) * 0.35 + Math.sin(temps * 1.1 + rang * 2) * 0.008)
      p.pivot.updateMatrix()
      const cache = p.pivot.position.y < -2.5
      p.vues.forEach((m, v) => (m.visible = v === p.vue && !cache))
      matrice.makeTranslation(0, 0.008, 0).multiply(projeter).multiply(p.pivot.matrix)
      p.ombres.forEach((o, v) => {
        o.visible = v === p.vue && p.pivot.position.y > -0.05
        o.matrix.copy(matrice)
      })
    }

    return {
      taille(l, h) {
        largeur = l
        hauteur = h
        etroit = l / h < 0.95
        camera.aspect = l / h
      },
      image(temps, dt) {
        const cible = progres(section) * 7
        u = u < 0 ? cible : suivre(u, cible, 11, dt)
        const k = Math.min(6, Math.floor(u))
        const e = lisse(0.42, 1, u - k)
        const [a, b] = [plan(k), plan(k + 1)]
        const ici = k + e
        // Pendant le trajet entre deux portes, aucun texte
        const acte = e < 0.12 ? k : e > 0.86 ? k + 1 : -1
        if (acte !== courant) {
          courant = acte
          siActe(acte)
        }

        oeil.lerp(souris, 1 - Math.exp(-3.5 * dt))
        const serre = Math.min(1, ici, 7 - ici)
        const recul = Math.sin(e * Math.PI) * (k > 0 && k < 6 ? 0.55 : 0)
        camera.position.set(melange(a.x, b.x, e) + oeil.x * 0.24 * serre, melange(a.y, b.y, e) - oeil.y * 0.12 * serre, melange(a.z, b.z, e) + recul)
        camera.rotation.set(0, oeil.x * 0.024 * serre, 0)
        camera.setViewOffset(largeur, hauteur, -melange(a.dx, b.dx, e) * largeur, melange(a.dy, b.dy, e) * hauteur, largeur, hauteur)

        const large = 1 - serrer(serre * 1.6)
        const demi = melange(1.75, 8.2, large)
        const ombre = cle.shadow.camera
        if (Math.abs(ombre.right - demi) > 0.01) {
          ombre.left = -demi
          ombre.right = demi
          ombre.updateProjectionMatrix()
        }
        const foyer = melange(serrer(ici - 1, 0, 5) * PAS, milieu, large)
        cle.position.set(foyer - 2.1, 4.1, 4.6)
        cle.target.position.set(foyer, 1.1, -0.3)

        actes.forEach((c, i) => {
          const final = u > 6.6
          const ouvert = final || Math.abs(ici - (i + 1)) < 0.42
          const o = c.ouverture.vers(ouvert ? 1 : ici < 0.6 ? 0.06 : 0, dt)
          c.battant.rotation.y = -o * 1.72
          c.lumiere.uniforms.uForce.value = serrer(o) * 0.8 + 0.05
          const visible = Math.abs(c.x - camera.position.x) < camera.position.z * 0.31 * Math.max(1, camera.aspect) + PAS
          // Porte refermée : le mur est noir, comme la page
          c.groupe.visible = visible && (o > 0.012 || ici < 0.6)
          for (const [rang, couche] of c.couches.entries()) {
            const s = couche.ressort.vers(o > 0.12 + rang * 0.05 ? 1 : 0, dt)
            couche.mesh.scale.y = Math.max(0.001, s)
            couche.mesh.visible = s > 0.01
          }
          c.pantins.forEach((p, r) => animerPantin(p, o > 0.42 + r * 0.14, temps, dt, i + r))
        })
        rendu.render(scene, camera)
      },
      tourner() {
        const c = actes[courant - 1]
        c?.pantins.forEach((p) => {
          if (p.tour < 1) return
          p.vers = (p.vue + 1) % p.vues.length
          p.tour = 0
        })
      },
      touche(x, y) {
        const c = actes[courant - 1]
        if (!c) return false
        rayon.setFromCamera(new THREE.Vector2((x / largeur) * 2 - 1, 1 - (y / hauteur) * 2), camera)
        return rayon.intersectObjects(c.pantins.flatMap((p) => p.vues.filter((m) => m.visible))).length > 0
      },
      pointeur(x, y) {
        souris.set((x / largeur) * 2 - 1, (y / hauteur) * 2 - 1)
      },
      liberer() {
        fini = true
        cle.shadow.dispose()
        for (const m of [noir, papier, tranche, ombreMat]) m.dispose()
        vider(scene)
      },
    }
  }
