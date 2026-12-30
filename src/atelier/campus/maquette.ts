import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import { lisse, melange, progres, serrer, suivre, vider, type Contenu } from "../outils/moteur"
import type { Batiment } from "../textes"
import { creerCommun, creerMatiere, creerProfondeur, creerVitre } from "./matiere"

const FOV = 24
const EPAISSEUR = 0.085

export type Maquette = Contenu & {
  montrer(b: Batiment): void
  heure(h: number): void
  couleurs(oui: boolean): void
  tourner(radians: number): void
  incliner(radians: number): void
  lancer(vitesse: number): void
}

type Modele = { groupe: THREE.Group; demi: THREE.Vector2; hauteur: number; lumiere: THREE.Texture; angle: number }

/** Attribut quantifié → nombres à virgule, dans l'espace de la maquette. */
function etaler(attribut: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, taille: number) {
  const sortie = new Float32Array(attribut.count * taille)
  for (let i = 0; i < attribut.count; i++) for (let k = 0; k < taille; k++) sortie[i * taille + k] = attribut.getComponent(i, k)
  return new THREE.BufferAttribute(sortie, taille)
}

const JOUR = new THREE.Color("#dfe9f4")
const ROSE = new THREE.Color("#f3b48c")
const BLEU = new THREE.Color("#33507f")
const MIDI = new THREE.Color("#fff2dc")
const COUCHANT = new THREE.Color("#ff8a3c")

export const creerMaquette =
  (section: HTMLElement, depart: Batiment, heureDepart: number, siPret: (id: string) => void) =>
  (rendu: THREE.WebGLRenderer, conteneur: HTMLElement, leger: boolean): Maquette => {
    rendu.shadowMap.enabled = true
    rendu.shadowMap.type = THREE.PCFShadowMap
    rendu.toneMapping = THREE.NeutralToneMapping
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 40)
    const commun = creerCommun()
    const matieres = { opaque: creerMatiere(commun, false), claustra: creerMatiere(commun, true), vitre: creerVitre(commun) }
    const profondeurs = { opaque: creerProfondeur(commun, false), claustra: creerProfondeur(commun, true) }
    const base = `${import.meta.env.BASE_URL}atelier/campus/`

    const soleil = new THREE.DirectionalLight("#ffffff", 3)
    soleil.castShadow = true
    soleil.shadow.mapSize.setScalar(leger ? 1024 : 2048)
    soleil.shadow.bias = -0.0004
    soleil.shadow.normalBias = 0.006
    soleil.shadow.radius = 2.4
    Object.assign(soleil.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.5, far: 9 })
    const doux = new THREE.HemisphereLight("#ffffff", "#c9b89c", 0.5)
    scene.add(soleil, soleil.target, doux)

    const plateau = new THREE.Group()
    scene.add(plateau)

    // Socle en contreplaqué : ses couches se voient sur la tranche
    const chant = new THREE.MeshStandardMaterial({ color: "#d9b98a", roughness: 0.8 })
    chant.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vS;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvS = position;")
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vS;")
        .replace("#include <color_fragment>", `#include <color_fragment>
          diffuseColor.rgb *= mix(vec3(.66, .5, .36), vec3(1.08), step(.5, fract(vS.y * 3.5 + .25)));`)
    }
    const socle = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), chant)
    socle.receiveShadow = socle.castShadow = true
    plateau.add(socle)

    // Table : seulement l'ombre
    const table = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.26, color: "#1a1410" }))
    table.rotation.x = -Math.PI / 2
    table.position.y = -EPAISSEUR
    table.receiveShadow = true
    scene.add(table)
    const contact = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uDemi: { value: new THREE.Vector2(1, 1) }, uForce: { value: 0.5 }, uHalo: { value: 0 } },
        vertexShader: /* glsl */ `varying vec2 vP; void main(){ vP = position.xy * 5.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * 5., 0., 1.); }`,
        fragmentShader: /* glsl */ `uniform vec2 uDemi; uniform float uForce, uHalo; varying vec2 vP;
          void main(){ vec2 q = max(abs(vP) - uDemi, 0.); float d = length(q);
            float a = uForce * (.75 * exp(-d * 24.) + .42 * exp(-d * 5.)) * smoothstep(1.6, .8, d);
            vec3 halo = vec3(1., .62, .3) * uHalo * exp(-d * 3.2) * smoothstep(1.6, .6, d);
            gl_FragColor = vec4(mix(vec3(.08, .06, .05), halo, uHalo), max(a, uHalo * .25 * exp(-d * 3.2) * smoothstep(1.6, .6, d))); }`,
      }),
    )
    contact.rotation.x = -Math.PI / 2
    contact.position.y = 0.001 - EPAISSEUR
    contact.renderOrder = 1
    plateau.add(contact)

    const gltf = new GLTFLoader()
    gltf.setMeshoptDecoder(MeshoptDecoder)
    const images = new THREE.ImageBitmapLoader()
    images.setOptions({ imageOrientation: "none", premultiplyAlpha: "none", colorSpaceConversion: "none" })
    const cache = new Map<string, Promise<Modele>>()

    const charger = (b: Batiment) => {
      const deja = cache.get(b.id)
      if (deja) return deja
      const promesse = Promise.all([gltf.loadAsync(`${base}${b.id}.glb`), images.loadAsync(`${base}${b.id}.avif`)]).then(([fichier, image]) => {
        const groupe = new THREE.Group()
        const boite = new THREE.Box3()
        fichier.scene.updateMatrixWorld(true)
        fichier.scene.traverse((objet) => {
          if (!(objet instanceof THREE.Mesh)) return
          const source = objet.geometry as THREE.BufferGeometry
          const nom = (objet.name || objet.parent?.name || "opaque") as keyof typeof matieres
          const g = new THREE.BufferGeometry()
          g.setAttribute("position", etaler(source.attributes.position, 3).applyMatrix4(objet.matrixWorld))
          g.setAttribute("normal", etaler(source.attributes.normal, 3))
          g.setAttribute("_info", source.attributes._info.clone())
          if (source.attributes.uv) g.setAttribute("lum", etaler(source.attributes.uv, 2))
          if (source.attributes.uv1) g.setAttribute("motif", etaler(source.attributes.uv1, 2))
          if (source.index) g.setIndex(source.index)
          source.dispose()
          ;(objet.material as THREE.Material).dispose()
          const mesh = new THREE.Mesh(g, matieres[nom] ?? matieres.opaque)
          mesh.frustumCulled = false
          if (nom !== "vitre") {
            mesh.castShadow = mesh.receiveShadow = true
            mesh.customDepthMaterial = nom === "claustra" ? profondeurs.claustra : profondeurs.opaque
          } else mesh.renderOrder = 3
          g.computeBoundingBox()
          boite.union(g.boundingBox!)
          groupe.add(mesh)
        })
        const lumiere = new THREE.Texture(image)
        lumiere.flipY = false
        lumiere.channel = 0
        lumiere.anisotropy = 4
        lumiere.generateMipmaps = false
        lumiere.minFilter = THREE.LinearFilter
        lumiere.needsUpdate = true
        return { groupe, demi: new THREE.Vector2(Math.max(-boite.min.x, boite.max.x), Math.max(-boite.min.z, boite.max.z)), hauteur: boite.max.y, lumiere, angle: b.angle }
      })
      cache.set(b.id, promesse)
      return promesse
    }

    let fini = false
    let largeur = 1
    let hauteur = 1
    let heure = heureDepart
    let versHeure = heureDepart
    let couleur = 1
    let versCouleur = 1
    let modele: Modele | null = null
    let suivant: Modele | null = null
    let attendu = depart.id
    let montage = 0
    let lacet = depart.angle - 0.9
    let vitesse = 0
    let libre = false
    let inclinaison = 0.44
    let versInclinaison = 0.44
    const demi = new THREE.Vector2(0.8, 1)
    let sommet = 0.5
    let deplie = 0
    const centre = new THREE.Vector3()

    const montrer = (b: Batiment) => {
      attendu = b.id
      charger(b).then((m) => {
        if (fini || attendu !== b.id || m === modele) return
        suivant = m
        siPret(b.id)
      }).catch(() => undefined)
    }
    montrer(depart)

    const eclairer = () => {
      const t = (heure - 6.1) / 12.1
      const haut = Math.sin(Math.PI * t)
      const jour = lisse(-0.06, 0.34, haut)
      const rase = 1 - lisse(0.04, 0.62, haut)
      soleil.position.set(-Math.cos(Math.PI * serrer(t, 0.02, 0.98)) * 3.1, Math.max(0.2, haut) * 3.2, 1.9).normalize().multiplyScalar(5)
      soleil.color.copy(MIDI).lerp(COUCHANT, rase)
      soleil.intensity = 3.5 * lisse(0, 0.22, haut) * (1 - 0.25 * rase)
      const teinte = commun.uCielTeinte.value as THREE.Color
      teinte.copy(JOUR).lerp(ROSE, rase * 0.7 * jour).lerp(BLEU, 1 - jour)
      commun.uCiel.value = melange(0.34, 0.8, jour)
      doux.intensity = melange(0.16, 0.75, jour)
      doux.color.copy(teinte)
      const soir = heure > 12 ? 1 : 0
      ;(commun.uLampes.value as THREE.Vector2).set(soir * lisse(17.4, 18.1, heure) * 1.9, soir * lisse(18.5, 19.4, heure) * 1.8)
      const nuit = 1 - jour
      ;(table.material as THREE.ShadowMaterial).opacity = 0.3 * lisse(0, 0.25, haut)
      const c = contact.material as THREE.ShaderMaterial
      c.uniforms.uForce.value = melange(0.5, 0.85, nuit)
      c.uniforms.uHalo.value = nuit * (commun.uLampes.value as THREE.Vector2).x * 0.22
    }

    const cadrer = () => {
      const rayon = Math.hypot(demi.x, demi.y)
      const t = Math.tan((FOV * Math.PI) / 360)
      const etroit = largeur / hauteur < 0.95
      const parLargeur = (rayon * (etroit ? 1.02 : 1.12)) / t / camera.aspect / (etroit ? 1 : 0.84)
      const parHauteur = (rayon * Math.sin(inclinaison) + sommet * 0.6) / t / (etroit ? 0.62 : 0.66)
      const d = Math.max(parLargeur, parHauteur) + rayon * 0.5
      centre.set(0, sommet * 0.36, 0)
      camera.position.set(0, centre.y + Math.sin(inclinaison) * d, Math.cos(inclinaison) * d)
      camera.lookAt(centre)
      camera.setViewOffset(largeur, hauteur, etroit ? 0 : -0.13 * largeur, etroit ? 0.05 * hauteur : 0.045 * hauteur, largeur, hauteur)
    }

    return {
      taille(l, h) {
        largeur = l
        hauteur = h
        camera.aspect = l / h
      },
      image(_temps, dt) {
        heure = suivre(heure, versHeure, 7, dt)
        couleur = suivre(couleur, versCouleur, 5, dt)
        commun.uCouleur.value = couleur
        deplie = Math.max(deplie, progres(section))

        // Démontage de l'ancien bâtiment, puis montage du nouveau
        if (suivant) {
          montage = modele ? montage - dt / 0.7 : 0
          if (montage <= 0) {
            if (modele) plateau.remove(modele.groupe)
            else {
              demi.copy(suivant.demi)
              sommet = suivant.hauteur
            }
            modele = suivant
            suivant = null
            montage = 0
            plateau.add(modele.groupe)
            commun.uLumiere.value = modele.lumiere
            if (!libre) lacet = modele.angle - 1.1
          }
        } else if (modele) {
          const vu = conteneur.getBoundingClientRect()
          if (vu.top < window.innerHeight * 0.55) montage = Math.min(1, montage + dt / 2.1)
          demi.lerp(modele.demi, 1 - Math.exp(-5 * dt))
          sommet = suivre(sommet, modele.hauteur, 5, dt)
          if (!libre) lacet = suivre(lacet, modele.angle, 1.5, dt)
        }
        commun.uMontage.value = montage
        if (libre) {
          lacet += vitesse * dt
          vitesse *= Math.exp(-2.6 * dt)
        }
        inclinaison = suivre(inclinaison, versInclinaison, 8, dt)

        plateau.rotation.y = -lacet
        socle.scale.set(demi.x * 2 + 0.002, EPAISSEUR, demi.y * 2 + 0.002)
        socle.position.y = -EPAISSEUR / 2 - 0.002
        ;((contact.material as THREE.ShaderMaterial).uniforms.uDemi.value as THREE.Vector2).copy(demi)
        eclairer()
        cadrer()
        rendu.render(scene, camera)
      },
      montrer(b) {
        libre = false
        vitesse = 0
        montrer(b)
      },
      heure(h) {
        versHeure = h
      },
      couleurs(oui) {
        versCouleur = oui ? 1 : 0
      },
      tourner(radians) {
        libre = true
        vitesse = 0
        lacet -= radians
      },
      incliner(radians) {
        versInclinaison = serrer(versInclinaison + radians, 0.16, 0.95)
      },
      lancer(v) {
        libre = true
        vitesse = serrer(-v, -7, 7)
      },
      liberer() {
        fini = true
        soleil.shadow.dispose()
        for (const p of cache.values())
          void p.then((m) => {
            vider(m.groupe)
            m.lumiere.dispose()
            ;(m.lumiere.image as ImageBitmap).close()
          }).catch(() => undefined)
        for (const m of [...Object.values(matieres), ...Object.values(profondeurs), chant]) m.dispose()
        vider(scene)
      },
    }
  }
