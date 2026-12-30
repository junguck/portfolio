import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera"
import { Engine } from "@babylonjs/core/Engines/engine"
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight"
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight"
import { PointLight } from "@babylonjs/core/Lights/pointLight"
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator"
import "@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent"
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial"
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color"
import { Vector3 } from "@babylonjs/core/Maths/math.vector"
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder"
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder"
import type { Mesh } from "@babylonjs/core/Meshes/mesh"
import { TransformNode } from "@babylonjs/core/Meshes/transformNode"
import { Scene } from "@babylonjs/core/scene"
import { creerBoucle } from "../outils/boucle"
import type { Monter } from "../outils/contrat"
import { suivrePointeur, type Point } from "../outils/pointeur"
import { toile } from "../outils/toile"
import { arche, cadre, centreDe, disque, extruder, fleche, tige } from "./formes"

type Piece = "porte" | "arche" | "plein" | "disque" | "bloc"
/** Un mobile est un arbre : au bout d'un fil pend une pièce, ou une tige qui porte deux autres fils. */
type Branche = { fil: number; repos: number } & ({ piece: Piece } | { gauche: [number, Branche]; droite: [number, Branche] })

const MOBILE: Branche = {
  fil: 1.0,
  repos: 0.12,
  gauche: [
    1.75,
    {
      fil: 0.4,
      repos: -0.2,
      gauche: [0.95, { fil: 0.35, repos: 0.25, piece: "porte" }],
      droite: [0.8, { fil: 1.35, repos: -0.5, piece: "bloc" }],
    },
  ],
  droite: [
    1.35,
    {
      fil: 0.55,
      repos: 0.3,
      gauche: [0.75, { fil: 1.0, repos: 0.2, piece: "disque" }],
      droite: [
        0.95,
        {
          fil: 0.35,
          repos: -0.35,
          gauche: [0.62, { fil: 0.85, repos: 0.5, piece: "arche" }],
          droite: [0.55, { fil: 0.3, repos: -0.4, piece: "plein" }],
        },
      ],
    },
  ],
}

type Noeud = {
  pivot: TransformNode
  repos: number
  angle: number
  vitesse: number
  raideur: number
  balance: number
  elan: number
  /** Points où le vent peut pousser, dans le repère du pivot. */
  prises: Vector3[]
}

const monter: Monter = (hote, { calme, leger, nuit }) => {
  const canvas = document.createElement("canvas")
  hote.append(canvas)
  const moteur = new Engine(canvas, true, { preserveDrawingBuffer: false, stencil: false, loseContextOnDispose: true, powerPreference: "high-performance" })
  moteur.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, leger ? 1.75 : 2))
  const scene = new Scene(moteur)
  scene.autoClear = true
  scene.skipPointerMovePicking = true
  scene.detachControl()

  const camera = new FreeCamera("oeil", new Vector3(0, 0, -11), scene)
  camera.fov = 0.6
  const soleil = new DirectionalLight("soleil", new Vector3(0.5, -0.62, 1).normalize(), scene)
  soleil.position = new Vector3(-4, 5, -8)
  soleil.shadowFrustumSize = 13
  soleil.shadowMinZ = 1
  soleil.shadowMaxZ = 24
  const ambiance = new HemisphericLight("ambiance", new Vector3(0, 0.25, -1), scene)
  ambiance.specular = Color3.Black()
  const braise = new PointLight("braise", new Vector3(0, 0, -0.6), scene)
  braise.diffuse = new Color3(1, 0.36, 0.08)
  braise.specular = new Color3(1, 0.4, 0.1)
  braise.range = 9

  const noir = new StandardMaterial("noir", scene)
  noir.specularPower = 28
  noir.backFaceCulling = false
  noir.twoSidedLighting = true
  const orange = new StandardMaterial("orange", scene)
  orange.specularColor = Color3.Black()
  orange.backFaceCulling = false
  orange.twoSidedLighting = true
  const mur = new StandardMaterial("mur", scene)
  mur.specularColor = Color3.Black()

  const ombres = new ShadowGenerator(leger ? 1024 : 2048, soleil)
  if (leger) ombres.usePercentageCloserFiltering = true
  else {
    ombres.useContactHardeningShadow = true
    ombres.contactHardeningLightSizeUVRatio = 0.035
  }
  ombres.bias = 0.004

  const fond = CreatePlane("mur", { width: 60, height: 40 }, scene)
  fond.position.z = 1.9
  fond.material = mur
  fond.receiveShadows = true

  const fabriquer: Record<Piece, () => { mesh: Mesh; demi: number; bas: number }> = {
    porte: () => {
      const creux = arche(0.82, 1.62)
      return { mesh: extruder("porte", cadre(creux, 0.3), creux, 0.16, scene), demi: 0.6, bas: 0.9 }
    },
    arche: () => ({ mesh: extruder("arche", arche(1.0, 1.45), arche(0.52, 1.21).map(([x, y]) => [x, y - 0.24]), 0.14, scene), demi: 0.4, bas: 0.7 }),
    plein: () => {
      const c = arche(0.6, 0.95)
      return { mesh: extruder("plein", c, centreDe(c, -0.95), 0.12, scene), demi: 0.25, bas: 0.5 }
    },
    disque: () => {
      const c = disque(0.46)
      return { mesh: extruder("disque", c, centreDe(c, -0.46), 0.1, scene), demi: 0.35, bas: 0.46 }
    },
    bloc: () => {
      const c: [number, number][] = [[-0.17, -1.15], [-0.17, 0], [0.17, 0], [0.17, -1.15], [-0.17, -1.15]]
      return { mesh: extruder("bloc", c, centreDe(c, -0.55), 0.3, scene), demi: 0.14, bas: 0.6 }
    },
  }

  const noeuds: Noeud[] = []
  let foyer: TransformNode | null = null
  const suspendre = (branche: Branche, parent: TransformNode | null, x: number, y: number) => {
    const pivot = new TransformNode("pivot", scene)
    pivot.parent = parent
    pivot.position.set(x, y, 0)
    const fil = CreateCylinder("fil", { height: branche.fil, diameter: 0.016, tessellation: 6 }, scene)
    fil.parent = pivot
    fil.position.y = -branche.fil / 2
    fil.material = noir
    ombres.addShadowCaster(fil)
    const noeud: Noeud = { pivot, repos: branche.repos, angle: branche.repos, vitesse: 0, raideur: 0.7, balance: 0, elan: 0, prises: [] }
    noeuds.push(noeud)
    if ("piece" in branche) {
      const { mesh, demi, bas } = fabriquer[branche.piece]()
      mesh.parent = pivot
      mesh.position.y = -branche.fil - (branche.piece === "porte" ? 0.3 : 0)
      mesh.material = branche.piece === "disque" ? orange : noir
      if (branche.piece === "disque") foyer = mesh
      ombres.addShadowCaster(mesh)
      noeud.prises = [new Vector3(-demi, -branche.fil - bas, 0), new Vector3(demi, -branche.fil - bas, 0)]
      noeud.raideur = 1.5
      return
    }
    const [g, bg] = branche.gauche
    const [d, bd] = branche.droite
    const barre = extruder("tige", tige(g, d, 0.018), tige(g, d, -0.018), 0.036, scene)
    barre.parent = pivot
    barre.position.y = -branche.fil
    barre.material = noir
    ombres.addShadowCaster(barre)
    noeud.prises = [new Vector3(-g, -branche.fil - 0.9, 0), new Vector3(d, -branche.fil - 0.9, 0)]
    suspendre(bg, pivot, -g, -branche.fil + fleche(g))
    suspendre(bd, pivot, d, -branche.fil + fleche(d))
  }
  suspendre(MOBILE, null, 0, 3.1)
  const plafond = CreateCylinder("plafond", { height: 5, diameter: 0.016, tessellation: 6 }, scene)
  plafond.position.set(0, 5.6, 0)
  plafond.material = noir

  const rvb = (h: string) => Color3.FromHexString(h)
  const eclairer = (sombre: boolean) => {
    mur.diffuseColor = rvb(sombre ? "#5a4a45" : "#ecebe9")
    ambiance.intensity = sombre ? 0.2 : 0.54
    ambiance.groundColor = new Color3(0.5, 0.5, 0.5)
    soleil.intensity = sombre ? 0.42 : 0.5
    braise.intensity = sombre ? 2.6 : 0.05
    noir.diffuseColor = rvb(sombre ? "#2a2220" : "#1b1919")
    noir.specularColor = new Color3(0.22, 0.2, 0.19)
    orange.diffuseColor = rvb("#ff5114")
    orange.emissiveColor = rvb(sombre ? "#ff5a1c" : "#8a2204")
    scene.clearColor = Color4.FromColor3(mur.diffuseColor)
  }

  const cadrer = () => {
    moteur.resize()
    const t = Math.tan(camera.fov / 2)
    camera.position.z = -Math.max(5.7 / 2 / t, 7.7 / 2 / (t * moteur.getAspectRatio(camera)))
  }

  const main = { x: 0, y: 0, vx: 0, vy: 0, la: false, bx: 0, by: 0 }
  const monde = new Vector3()
  /** Une poussée au point (x, y) du plan du mobile. */
  const pousser = (x: number, y: number, fx: number, fz: number, rayon: number) => {
    for (const n of noeuds) {
      const m = n.pivot.getWorldMatrix()
      const o = n.pivot.getAbsolutePosition()
      for (const prise of n.prises) {
        Vector3.TransformCoordinatesToRef(prise, m, monde)
        const d = Math.hypot(monde.x - x, monde.y - y) / rayon
        if (d > 1) continue
        const f = (1 - d * d) ** 2
        n.vitesse += ((monde.z - o.z) * fx - (monde.x - o.x) * fz) * f
        n.elan += fx * f * 0.35
      }
    }
  }
  const placer = (p: Point) => {
    const t = Math.tan(camera.fov / 2) * -camera.position.z
    return [(p.x * 2 - 1) * t * moteur.getAspectRatio(camera), (1 - p.y * 2) * t]
  }

  const dessiner = () => {
    for (const n of noeuds) {
      n.pivot.rotation.y = n.angle
      n.pivot.rotation.z = n.balance
    }
    if (foyer) {
      const o = (foyer as TransformNode).getAbsolutePosition()
      braise.position.set(o.x, o.y - 0.46, 0.55)
    }
    scene.render()
  }
  const boucle = creerBoucle((dt, temps) => {
    noeuds.forEach((n, i) => {
      // Un souffle d'air permanent, puis le ressort du fil et son frottement.
      const souffle = Math.sin(temps * (0.31 + i * 0.047) + i * 2.1) * 0.16
      n.vitesse += (-n.raideur * (n.angle - n.repos) + souffle - 0.42 * n.vitesse) * dt
      n.vitesse = Math.max(-7, Math.min(7, n.vitesse))
      n.angle += n.vitesse * dt
      n.elan += (-13 * n.balance - 1.1 * n.elan) * dt
      n.balance += n.elan * dt
    })
    camera.position.x += (main.bx * 0.5 - camera.position.x) * Math.min(1, dt * 2.5)
    camera.position.y += (main.by * 0.25 - camera.position.y) * Math.min(1, dt * 2.5)
    camera.setTarget(new Vector3(0, 0, 0))
    dessiner()
  })

  const oublier = suivrePointeur(hote, {
    bouger(p) {
      const [x, y] = placer(p)
      main.bx = p.x * 2 - 1
      main.by = 1 - p.y * 2
      if (main.la && !calme) {
        const dx = x - main.x
        const force = Math.min(0.6, Math.hypot(dx, y - main.y))
        pousser(x, y, dx * 2.2, force * 2.4, 1.3)
      }
      main.x = x
      main.y = y
      main.la = true
    },
    quitter: () => (main.la = false),
    toucher(p) {
      const [x, y] = placer(p)
      pousser(x, y, (Math.random() - 0.5) * 1.5, 3.2, 2.1)
      if (!calme) return
      // Mode calme : la poussée donne une nouvelle pose, sans animation.
      for (const n of noeuds) {
        n.angle = n.repos + n.vitesse * 0.4
        n.vitesse = n.elan = 0
      }
      dessiner()
    },
  })

  eclairer(nuit)
  cadrer()
  dessiner()
  return scene.whenReadyAsync().then(() => {
    dessiner()
    return {
      reprendre: () => !calme && boucle.demarrer(),
      suspendre: boucle.arreter,
      redimensionner() {
        cadrer()
        dessiner()
      },
      eclairer(n) {
        eclairer(n)
        dessiner()
      },
      detruire() {
        boucle.arreter()
        oublier()
        scene.dispose()
        moteur.dispose()
        canvas.remove()
      },
    }
  })
}

const Mobile = toile(monter, "Mobile. Espace pour le pousser.")
export default Mobile
