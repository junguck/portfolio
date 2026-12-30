import * as THREE from "three"
import { creerCuisson } from "./cuisson"
import { creerFoule, relais } from "./foule"
import {
  arceau, boiteBiseautee, boiteSimple, carre, cone, Fusion, gelule, instancier, instancierLot, palmier, plaqueRonde, portique, ruban,
} from "./geometries"
import { creerInterface, GLYPHE } from "./interface"
import * as N from "./nuanceurs"
import { hasard, rvb } from "./outils"
import { BOUTIQUE, COEUR, construire, FOOT, SCENE, T, type Chantier } from "./plan"
import { creerTelephone } from "./telephone"
import { creerUniformes } from "./uniformes"

const CREUX = Math.PI * 0.35355
const TOUR = CREUX + Math.SQRT1_2

/** Position sur le chemin en cœur : t va du creux (0) à la pointe (1), `cote` choisit la moitié. */
function surCoeur(t: number, cote: number, v: THREE.Vector3) {
  const s = t * TOUR
  let x: number
  let y: number
  if (s < CREUX) {
    const a = 2.35619 - s / 0.35355
    x = 0.25 + 0.35355 * Math.cos(a)
    y = 0.75 + 0.35355 * Math.sin(a)
  } else x = y = 0.5 - (s - CREUX) * Math.SQRT1_2
  return v.set(COEUR.x + cote * x * COEUR.t, 0.06, COEUR.z + (0.52 - y) * COEUR.t)
}

const [A, B, C] = [N.VOL.a, N.VOL.b, N.VOL.c].map((v) => new THREE.Vector3(...v))
function ballonA(t: number, v: THREE.Vector3) {
  const u = 1 - t
  return v.set(0, 0, 0).addScaledVector(A, u * u).addScaledVector(B, 2 * u * t).addScaledVector(C, t * t)
}

/** L'intérieur de la boutique, ses plantes et ses tables. */
function vitrine(c: Chantier) {
  const { x, z, l, p } = BOUTIQUE
  const h = hasard(41)
  const teintes = ["#FF7BB3", "#1DB954", "#7FD7FF", "#FFC7DE", "#FFFFFF", "#F2B45C"].map(rvb)
  for (let i = 0; i < 3; i++) {
    const y = 0.26 + i * 0.19
    c.boites.poser(x, y, z - p + 0.14, l - 0.1, 0.01, 0.08, { teinte: T.bois, r: 0.004 })
    for (let k = 0; k < 15; k++) {
      const t = 0.035 + h() * 0.04
      c.boites.poser(x - l + 0.2 + k * 0.143, y + 0.01 + t, z - p + 0.15, 0.03 + h() * 0.022, t, 0.04, { teinte: teintes[Math.floor(h() * 6)], r: 0.012 })
    }
  }
  c.boites.poser(x + 0.25, 0.17, z - 0.12, 0.42, 0.11, 0.09, { teinte: T.bois })
  c.boites.poser(x + 0.25, 0.29, z - 0.12, 0.45, 0.012, 0.11, { teinte: T.clair })
  for (const s of [-0.65, 0, 0.65]) c.boites.poser(x + s, 0.84, z - 0.05, 0.2, 0.012, 0.05, { teinte: rvb("#FFE3C4"), p: 4, q: 5 })
  for (const s of [-1, 1]) {
    c.boites.poser(x + s * (l + 0.02), 0.12, z + p + 0.2, 0.07, 0.07, 0.07, { teinte: T.terre, r: 0.02 })
    c.arbre(x + s * (l + 0.02), z + p + 0.2, 0.42, h())
  }
  for (const s of [-0.82, 0.95]) {
    c.plaques.poser(x + s, 0.2, z + p + 0.62, 0.11, 0.01, 0.11, { r: 0.11, teinte: T.clair, p: 5 })
    c.batons.poser(x + s, 0.12, z + p + 0.62, 0.01, 0.08, 0.01, { teinte: T.metal })
    for (const k of [-1, 1]) c.boites.poser(x + s + k * 0.19, 0.1, z + p + 0.62, 0.042, 0.04, 0.042, { teinte: T.bois, r: 0.02 })
  }
}

/** Arche de la bibliothèque, coque de scène, enseigne. */
function ouvrages() {
  const f = new Fusion()
  for (const cote of [-1, 1]) {
    f.ajouter(portique(1.36, 2.45, 0.72, 1.22, cote, 0.8, 0.03).translate(0, 0.05, -16.6), { teinte: T.clair, cote })
    f.ajouter(new THREE.PlaneGeometry(0.76, 2.0).translate(cote * 0.38, 1.0, -16.5), { teinte: rvb("#FFB777"), cote, emission: 0.95 })
  }
  for (let i = 0; i < 5; i++)
    f.ajouter(arceau(1.42 - i * 0.15, 0.34 - i * 0.04, 0.085, 0.13).translate(SCENE.x, 0.1, SCENE.z - 1.1 - i * 0.17), { teinte: T.clair, cote: -1 })
  f.ajouter(new THREE.PlaneGeometry(1.5, 1.05).translate(SCENE.x, 0.6, SCENE.z - 1.78), { teinte: rvb("#FFC7DE"), cote: -1, zone: 2, emission: 0.25 })
  const e = 0.34 / 175
  for (const { points, bleu } of GLYPHE) {
    const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2((x - 94) * e, (87.5 - y) * e)))
    f.ajouter(
      new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }).translate(BOUTIQUE.x, BOUTIQUE.h + 0.41, BOUTIQUE.z + BOUTIQUE.p - 0.05),
      { teinte: rvb(bleu ? "#7FD7FF" : "#FFFFFF"), cote: 1, zone: 4, emission: 1.3 },
    )
  }
  return f.finir()
}

export function creerCampus(tier: "high" | "low") {
  const fin = tier === "high"
  const U = creerUniformes()
  const libere: { dispose: () => void }[] = []
  const garder = <O extends { dispose: () => void }>(o: O) => {
    libere.push(o)
    return o
  }
  const groupe = new THREE.Group()
  const plan = construire(fin)
  vitrine(plan)

  type Nuanceur = { sommets: string; fragments: string }
  const matiere = (n: Nuanceur, o: THREE.ShaderMaterialParameters = {}, plus: Record<string, THREE.IUniform> = {}) =>
    garder(new THREE.ShaderMaterial({ vertexShader: n.sommets, fragmentShader: n.fragments, uniforms: { ...U, uMiroir: { value: 1 }, ...plus }, ...o }))
  const poser = (g: THREE.BufferGeometry, m: THREE.Material, ordre = 0) => {
    const maille = new THREE.Mesh(garder(g), m)
    maille.frustumCulled = false
    maille.renderOrder = ordre
    groupe.add(maille)
    return maille
  }
  /** Échelle négative : three inverse le sens des faces et garde le même programme. Les nuanceurs ignorent la matrice. */
  const retourner = (m: THREE.Mesh) => m.scale.set(1, -1, 1)
  /** Ajoute l'objet, et son double sous le sol de verre. */
  const refleter = (g: THREE.BufferGeometry, n: Nuanceur, o: THREE.ShaderMaterialParameters = {}, miroir = true) => {
    poser(g, matiere(n, o))
    if (miroir) retourner(poser(g, matiere(n, o, { uMiroir: { value: -1 } }), 1))
  }
  const additif = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const

  poser(new THREE.IcosahedronGeometry(1, 3), matiere(N.dome, { side: THREE.BackSide, depthWrite: false }), -10)

  // bâti
  refleter(instancierLot(boiteBiseautee(), plan.boites), N.boite, { defines: { BISEAU: 1 } }, fin)
  refleter(instancierLot(boiteSimple(), plan.batons), N.boite, {}, fin)
  refleter(instancierLot(boiteSimple(), plan.facades, true), N.facade)
  refleter(ouvrages(), N.libre)
  poser(instancierLot(plaqueRonde(fin ? 8 : 5), plan.plaques), matiere(N.plaque))
  poser(instancier(new THREE.IcosahedronGeometry(1, fin ? 4 : 2), plan.arbres.length / 4, { aLieu: [plan.arbres, 4] }), matiere(N.arbre))
  refleter(instancier(palmier(fin ? 13 : 9, fin ? 6 : 3), plan.palmiers.length / 4, { aLieu: [plan.palmiers, 4] }), N.palmier, { side: THREE.DoubleSide })

  // sol de verre, brume des bords
  const sol = poser(
    new THREE.PlaneGeometry(20, 43.3).rotateX(-Math.PI / 2),
    matiere(N.verre, { transparent: true, premultipliedAlpha: true }), 2,
  )
  sol.name = "verre"
  poser(new THREE.PlaneGeometry(520, 520).rotateX(-Math.PI / 2), matiere(N.plaine, { transparent: true, depthWrite: false }), 3)

  // habitants
  const foule = creerFoule(fin)
  U.uChemins.value = garder(foule.chemins)
  U.uEcart.value = 58 / foule.rangees
  const habitants = { aMarche: [foule.marche, 4], aAllure: [foule.allure, 4] } satisfies Record<string, [number[], number]>
  const corps = gelule(fin ? 8 : 5, 2)
  refleter(instancier(corps, foule.n, habitants), N.gelule)
  const double = <V>(t: V[]) => t.concat(t)
  poser(
    instancier(carre(), foule.n * 2, {
      aMarche: [double(foule.marche), 4],
      aAllure: [double(foule.allure), 4],
      aSol: [Array.from({ length: foule.n * 2 }, (_, i) => (i < foule.n ? 1 : 0)), 1],
    }),
    matiere(N.eclat, { ...additif, side: THREE.DoubleSide }), 5,
  )

  // halos fixes
  const lieux: number[] = []
  const teintes: number[] = []
  for (let i = 0; i < plan.halos.length; i += 8) {
    lieux.push(...plan.halos.slice(i, i + 4))
    teintes.push(...plan.halos.slice(i + 4, i + 8))
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    lieux.push(FOOT.x + s * (FOOT.l + 0.24), 2.64, FOOT.z + t * (FOOT.p - 0.5), 1.7)
    teintes.push(0.5, 0.9, 0.62, 0)
  }
  const reverberes = instancier(carre(), lieux.length / 4, { aLieu: [lieux, 4], aTeinte: [teintes, 4] })
  poser(reverberes, matiere(N.halo, additif), 6)
  poser(reverberes, matiere(N.halo, additif, { uMiroir: { value: -1 } }), 1)

  // faisceaux
  const depart: number[] = []
  const arrivee: number[] = []
  const couleur: number[] = []
  const rayon = (a: number[], b: number[], c: number[]) => {
    depart.push(...a)
    arrivee.push(...b)
    couleur.push(...c)
  }
  for (let i = 0; i < 4; i++) {
    const mx = (i < 2 ? -1 : 1) * (FOOT.l + 0.24)
    const mz = (i % 2 ? 1 : -1) * (FOOT.p - 0.5)
    rayon([FOOT.x + mx, 2.64, FOOT.z + mz, 0.16], [FOOT.x + mx * 0.25, 0.05, FOOT.z + mz * 0.3, 1.5], [0.1, 0.2, 0.13, i])
  }
  const artiste = [SCENE.x, 0.2, SCENE.z - 0.95]
  rayon([SCENE.x + 2.3, 4.3, SCENE.z + 0.9, 0.05], [...artiste, 0.5], [1.15, 0.74, 0.92, 12])
  rayon([SCENE.x - 2.0, 3.7, SCENE.z - 0.2, 0.04], [SCENE.x - 0.4, 0.2, SCENE.z - 1, 0.36], [0.42, 0.16, 0.26, 12])
  poser(instancier(cone(28), depart.length / 4, { aDepart: [depart, 4], aArrivee: [arrivee, 4], aTeinte: [couleur, 4] }), matiere(N.faisceau, { ...additif, side: THREE.DoubleSide }), 7)

  // arcs des services
  const arcs = { d: [] as number[], a: [] as number[], t: [] as number[] }
  const bleu = rvb("#7FD7FF")
  for (let i = 0; i < relais.length - 1; i++) {
    const [[x0, z0], [x1, z1]] = [relais[i], relais[i + 1]]
    arcs.d.push(x0, 0.2, z0, 0.5 + 0.3 * Math.hypot(x1 - x0, z1 - z0))
    arcs.a.push(x1, 0.2, z1, i)
    arcs.t.push(bleu[0] * 1.5, bleu[1] * 1.5, bleu[2] * 1.5, 0)
  }
  poser(instancier(ruban(40), relais.length - 1, { aDepart: [arcs.d, 4], aArrivee: [arcs.a, 4], aTeinte: [arcs.t, 4] }), matiere(N.arc, { ...additif, side: THREE.DoubleSide }), 8)

  // boutique
  const uBaie = { value: new THREE.Vector4(BOUTIQUE.x, BOUTIQUE.z + BOUTIQUE.p - 0.03, BOUTIQUE.l - 0.06, 0) }
  poser(new THREE.PlaneGeometry(2, 2), matiere(N.rideau, { side: THREE.DoubleSide }, { uBaie }))
  poser(new THREE.PlaneGeometry(2, 2, 1, 25), matiere(N.store, { side: THREE.DoubleSide }, { uBaie }))

  // ballon
  const uCentre = { value: new THREE.Vector3() }
  const uRoulis = { value: new THREE.Matrix3() }
  const ballon = poser(new THREE.IcosahedronGeometry(0.17, fin ? 12 : 6), matiere(N.ballon, {}, { uCentre, uRoulis }))
  poser(ruban(36), matiere(N.trainee, { ...additif, side: THREE.DoubleSide }), 8)

  // les deux promeneurs du cœur
  const roses = [rvb("#FF7BB3"), rvb("#7FD7FF")]
  const couple = roses.map((r) => {
    const centre = { value: new THREE.Vector3() }
    poser(corps, matiere(N.promeneur, {}, { uCentre: centre, uCouleur: { value: new THREE.Vector3(...r) }, uTaille: { value: 1.7 } }))
    return centre.value
  })
  const artisteC = { value: new THREE.Vector3(SCENE.x, 0.2, SCENE.z - 0.95) }
  poser(corps, matiere(N.promeneur, {}, { uCentre: artisteC, uCouleur: { value: new THREE.Vector3(1, 0.82, 0.9) }, uTaille: { value: 2 } }))
  const phares = instancier(carre(), 5, { aLieu: [Array(20).fill(0), 4], aTeinte: [Array(20).fill(0), 4] })
  poser(phares, matiere(N.phare, additif), 9)
  const pLieu = phares.attributes.aLieu as THREE.InstancedBufferAttribute
  const pTeinte = phares.attributes.aTeinte as THREE.InstancedBufferAttribute
  const phare = (i: number, v: THREE.Vector3, r: number, c: readonly number[], f: number) => {
    pLieu.setXYZW(i, v.x, v.y, v.z, r)
    pTeinte.setXYZW(i, c[0] * f, c[1] * f, c[2] * f, 0)
  }

  // lueur du départ, voile sous le texte
  poser(carre(), matiere(N.lueur, additif), 4)
  poser(carre(), matiere(N.lueur, additif, { uMiroir: { value: -1 } }), 1)
  const plein = new THREE.BufferGeometry()
  plein.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  plein.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
  poser(plein, matiere(N.voile, { transparent: true, depthTest: false, depthWrite: false }), 999)

  const barre = garder(creerInterface())
  U.uBarre.value = barre.texture
  const telephone = garder(creerTelephone(U, fin ? 16 : 9))
  telephone.groupe.traverse((o) => (o.frustumCulled = false))
  groupe.add(telephone.groupe)

  const cuisson = creerCuisson(plan, tier)
  U.uCuisson.value = cuisson.texture
  let cuit = false

  const v = new THREE.Vector3()
  const euler = new THREE.Euler()
  const m4 = new THREE.Matrix4()
  const scene2 = rvb("#FFC7DE")
  const vert = rvb("#7BF0A4")

  return {
    groupe,
    U,
    preparer(gl: THREE.WebGLRenderer) {
      if (cuit) return
      cuit = cuisson.cuire(gl)
    },
    /** Place ce qui bouge un par un : le ballon, les deux promeneurs, leurs halos. */
    animer(t: number, vol: number) {
      const rencontre = U.uCoeur.value.y
      const jardin = U.uForces.value[1]
      for (let i = 0; i < 2; i++) {
        const c = couple[i]
        surCoeur(U.uCoeur.value.x * 0.978, i ? 1 : -1, c)
        c.y += Math.abs(Math.sin(t * 4 + i)) * 0.02
        if (jardin < 0.01) c.y = -9
        phare(i, v.copy(c).setY(c.y + 0.26), 0.85 + rencontre * 0.35, roses[i], jardin * (1.4 - rencontre * 0.85))
      }
      ballonA(vol, uCentre.value)
      euler.set(-vol * 21 - t * 0.5, vol * 5, vol * 7)
      uRoulis.value.setFromMatrix4(m4.makeRotationFromEuler(euler))
      ballon.visible = vol > 0.001
      phare(2, uCentre.value, 0.7, vert, vol > 0.001 && vol < 1 ? 0.35 * U.uForces.value[0] : 0)
      phare(3, v.set(SCENE.x, 0.42, SCENE.z - 0.95), 1.1, scene2, U.uForces.value[2] * 0.8)
      artisteC.value.set(SCENE.x - U.uOuverture.value + Math.sin(t * 0.7) * 0.12, 0.2 + Math.abs(Math.sin(t * 2.6)) * 0.03, SCENE.z - 0.95)
      phare(4, v.set(BOUTIQUE.x, 0.55, BOUTIQUE.z + 0.8), 1.5, T.lampe, U.uForces.value[4] * U.uRideau.value * 0.28)
      if (U.uOuverture.value > 0.01) for (let i = 0; i < 5; i++) pTeinte.setXYZW(i, 0, 0, 0, 0)
      pLieu.needsUpdate = pTeinte.needsUpdate = true
    },
    dispose() {
      libere.forEach((o) => o.dispose())
      cuisson.dispose()
      cuit = false
    },
  }
}
