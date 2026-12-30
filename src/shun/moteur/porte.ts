import * as THREE from "three"
import { creerDegrade, lineaire, lireDegrade } from "./couleurs"
import { arcDePorte, blocPorte, extruder } from "./formes"
import { BASE, BOITES, ECLAIREMENT, PORTE } from "./glsl"
import type { Palier } from "./types"

export type Boite = {
  /** Centre, puis demi-axes (leur longueur donne la taille du rectangle). */
  c: [number, number, number]
  u: [number, number, number]
  v: [number, number, number]
  couleur: string
  force: number
  flou?: number
}

export type OptionsPorte = {
  demiLargeur?: number
  hauteur?: number
  profondeur?: number
  rayon?: number
  hautArche?: number
  recul?: number
  battant?: boolean
  biseau?: number
  boites: Boite[]
  palier: Palier
  /** Demi-largeur et longueur de la zone de sol éclairée. */
  tapis?: [number, number]
  albedoSol?: number
  refletSol?: number
  teinteSol?: [number, number, number]
  /** Lumière neutre au pied du bloc : force et étendue. */
  nappe?: number
  nappeLargeur?: number
  degrade?: [number, string][]
}

const SOMMET = /* glsl */ `
  uniform mat4 uLocale;
  varying vec3 vP;
  varying vec3 vN;
  void main() {
    vP = (uLocale * vec4(position, 1.0)).xyz;
    vN = mat3(uLocale) * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const SURFACE = /* glsl */ `
  varying vec3 vP;
  varying vec3 vN;
  uniform vec3 uCam;
  uniform vec3 uAlbedo;
  uniform vec3 uAmbiant;
  uniform float uRugosite;
  uniform float uF0;
  uniform float uSolLocal;
  ${BASE}
  ${BOITES}
  ${PORTE}
  ${ECLAIREMENT}
  void main() {
    vec3 N = normalize(vN);
    vec3 V = normalize(uCam - vP);
    float nv = sat(dot(N, V));
    vec3 R = reflect(-V, N);
    float F = schlick(uF0, nv, uRugosite);
    vec3 P = vP + N * 0.002;
    vec3 spec = refletBoites(P, R, uRugosite * 0.9) + rayonPorte(P, R, uRugosite * 0.32);
    // Le sol éclairé remonte dans le bas des volumes.
    float bas = exp(-max(vP.y, 0.0) * 1.6) * sat(0.5 - R.y);
    spec += eclairementPorte(vec3(vP.x + R.x * 0.4, 0.0, max(vP.z, 0.0) + 0.35 + max(R.z, 0.0) * 0.5), vec3(0.0, 1.0, 0.0)) * bas * uSolLocal;
    vec3 diffus = uAlbedo * (uAmbiant + diffusBoites(P, N) + eclairementPorte(P, N));
    gl_FragColor = vec4(diffus + spec * F, 1.0);
  }
`

const FOND = /* glsl */ `
  varying vec3 vP;
  varying vec3 vN;
  uniform sampler2D uPortail;
  uniform float uMelange;
  uniform vec2 uTaille;
  uniform vec3 uCam;
  uniform float uFuite;
  ${BASE}
  ${PORTE}
  void main() {
    // L'image est placée plus loin que le fond du bloc : elle glisse derrière la porte quand on bouge.
    vec3 d = vP - uCam;
    vec2 glisse = (d.xy / max(-d.z, 0.4) - vec2(vP.x, vP.y - 1.5) / 7.5) * uFuite;
    vec3 c = lumierePorte(vP.xy + glisse * uAvecImage, 0.0);
    if (uMelange > 0.0) c = mix(c, texture2D(uPortail, gl_FragCoord.xy / uTaille).rgb, uMelange);
    gl_FragColor = vec4(c, 1.0);
  }
`

const TAPIS = /* glsl */ `
  varying vec3 vP;
  varying vec3 vN;
  uniform vec3 uCam;
  uniform vec2 uTapis;
  uniform float uAlbedoSol;
  uniform float uRefletSol;
  uniform float uRugositeSol;
  uniform vec3 uTeinteSol;
  uniform vec4 uNappe;
  uniform vec2 uBloc;
  ${BASE}
  ${PORTE}
  ${ECLAIREMENT}

  float segment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    return length(pa - ba * sat(dot(pa, ba) / dot(ba, ba)));
  }

  /* Nappe de lumière neutre autour du bloc, creusée par l'ombre de contact des volumes. */
  vec3 nappe(vec2 q) {
    float largeur = (uBloc.x - uRayon) * 0.5;
    vec2 c = vec2(uRayon + largeur, -uBloc.y * 0.5);
    float piliers = sdRect(vec2(abs(q.x), q.y) - c, vec2(largeur, uBloc.y * 0.5));
    float contact = 1.0 - 0.9 * exp(-max(piliers, 0.0) / 0.38);
    float battant = segment(q, vec2(-uRayon, 0.0), vec2(-uRayon, 0.0) + uAngle * uRayon * 2.0);
    contact *= 1.0 - 0.75 * uBattant * exp(-max(battant - 0.03, 0.0) / 0.22);
    float v = (q.y - uNappe.y) / uNappe.z;
    float h = q.x / uNappe.w;
    return vec3(0.96, 0.97, 1.0) * uNappe.x * exp(-v * v - h * h) * contact;
  }

  void main() {
    vec3 V = normalize(uCam - vP);
    vec3 N = vec3(0.0, 1.0, 0.0);
    vec3 P = vec3(vP.x, 0.0, vP.z);
    vec3 c = eclairementPorte(P, N) * uAlbedoSol * uTeinteSol;

    // Reflet étiré vers le spectateur : on incline la normale dans le plan du regard.
    vec3 T = normalize(vec3(V.x, 0.0, V.z));
    vec3 reflet = vec3(0.0);
    float poids = 0.0;
    for (int i = 0; i < NB_REFLETS; i++) {
      float e = (float(i) + 0.5) / float(NB_REFLETS) * 2.0 - 1.0;
      float g = exp(-2.6 * e * e);
      vec3 n = normalize(N + T * e * uRugositeSol);
      vec3 R = reflect(-V, n);
      if (R.y > 0.0) reflet += rayonPorte(P, R, uRugositeSol) * g;
      poids += g;
    }
    c += reflet / poids * uTeinteSol * schlick(0.04, sat(V.y), 0.3) * uRefletSol;

    float bord = smoothstep(6.5, 3.0, abs(vP.x)) * smoothstep(1.0, 0.45, vP.z / uTapis.y);
    if (vP.z < 0.0) bord *= step(abs(vP.x), uRayon) * step(-uRecul, vP.z);
    gl_FragColor = vec4(c * bord + nappe(vP.xz), 1.0);
  }
`

/** Points d'échantillonnage du fond lumineux : position, aire, et couleur moyenne. */
function echantillonner(rayon: number, haut: number, colonnes: number, rangees: number) {
  const points: { x: number; y: number; aire: number }[] = []
  const l = (2 * rayon) / colonnes
  const h = haut / rangees
  const sous = 10
  for (let j = 0; j < rangees; j++)
    for (let i = 0; i < colonnes; i++) {
      let n = 0
      let sx = 0
      let sy = 0
      for (let b = 0; b < sous; b++)
        for (let a = 0; a < sous; a++) {
          const x = -rayon + l * (i + (a + 0.5) / sous)
          const y = h * (j + (b + 0.5) / sous)
          const dedans = y < haut - rayon || Math.hypot(x, y - haut + rayon) < rayon
          if (dedans) {
            n++
            sx += x
            sy += y
          }
        }
      if (n) points.push({ x: sx / n, y: sy / n, aire: (l * h * n) / (sous * sous) })
    }
  return { points, pas: Math.max(l, h) * 0.6 }
}

/** Le bloc noir et sa porte en arche : la pièce maîtresse de toutes les affiches. */
export function creerPorte(o: OptionsPorte) {
  const rayon = o.rayon ?? 0.6
  const hautArche = o.hautArche ?? 2.82
  const demiLargeur = o.demiLargeur ?? 1
  const hauteur = o.hauteur ?? 3.25
  const profondeur = o.profondeur ?? 0.9
  const recul = o.recul ?? 0.42
  const tapisL = o.tapis?.[0] ?? 16
  const tapisP = o.tapis?.[1] ?? 9
  const degrade = creerDegrade(o.degrade)
  const { points, pas } = o.palier === "high" ? echantillonner(rayon, hautArche, 4, 6) : echantillonner(rayon, hautArche, 2, 5)

  const vecs = (f: (b: Boite) => THREE.Vector3) => o.boites.map(f)
  const vide = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
  vide.needsUpdate = true

  const communs = {
    uRayon: { value: rayon },
    uHaut: { value: hautArche },
    uRecul: { value: recul },
    uAngle: { value: new THREE.Vector2(1, 0) },
    uForce: { value: 1 },
    uBattant: { value: o.battant === false ? 0 : 1 },
    uDegrade: { value: degrade as THREE.Texture },
    uImage: { value: vide as THREE.Texture },
    uAvecImage: { value: 0 },
    uCadrage: { value: new THREE.Vector4(1, 1, 0, 0) },
    uCam: { value: new THREE.Vector3() },
    uEch: { value: points.map((p) => new THREE.Vector3(p.x, p.y, p.aire)) },
    uEchC: {
      value: points.map((p) => {
        const c = lireDegrade(degrade, p.y / hautArche)
        return new THREE.Vector3(c.r, c.g, c.b)
      }),
    },
    uEchPas: { value: pas },
    uBoiteC: { value: vecs((b) => new THREE.Vector3(...b.c)) },
    uBoiteU: { value: vecs((b) => new THREE.Vector3(...b.u)) },
    uBoiteV: { value: vecs((b) => new THREE.Vector3(...b.v)) },
    uBoiteL: { value: vecs((b) => lineaire(b.couleur).multiplyScalar(b.force)) },
    uBoiteF: { value: o.boites.map((b) => b.flou ?? 0.6) },
    uAlbedo: { value: lineaire("#1a1a1c") },
    uAmbiant: { value: new THREE.Vector3(0.012, 0.012, 0.015) },
    uRugosite: { value: 0.36 },
    uF0: { value: 0.045 },
    uSolLocal: { value: 0.5 },
  }
  const defines: Record<string, string | number> = {
    NB_BOITES: o.boites.length,
    NB_ECH: points.length,
    NB_REFLETS: o.palier === "high" ? 9 : 5,
    AVEC_IMAGE: 1,
  }

  const identite = new THREE.Matrix4()
  const matBloc = new THREE.ShaderMaterial({
    vertexShader: SOMMET,
    fragmentShader: SURFACE,
    defines,
    uniforms: { ...communs, uLocale: { value: identite } },
  })
  const matriceBattant = new THREE.Matrix4()
  const matBattant = new THREE.ShaderMaterial({
    vertexShader: SOMMET,
    fragmentShader: SURFACE,
    defines,
    uniforms: { ...communs, uLocale: { value: matriceBattant }, uAlbedo: { value: lineaire("#212126") } },
  })
  const matBouton = new THREE.ShaderMaterial({
    vertexShader: SOMMET,
    fragmentShader: SURFACE,
    defines,
    uniforms: { ...communs, uLocale: { value: new THREE.Matrix4() }, uRugosite: { value: 0.16 }, uF0: { value: 0.35 } },
  })
  const matFond = new THREE.ShaderMaterial({
    vertexShader: SOMMET,
    fragmentShader: FOND,
    defines,
    uniforms: {
      ...communs,
      uLocale: { value: identite },
      uPortail: { value: null as THREE.Texture | null },
      uMelange: { value: 0 },
      uTaille: { value: new THREE.Vector2(1, 1) },
      uFuite: { value: 0.7 },
    },
  })
  const matTapis = new THREE.ShaderMaterial({
    vertexShader: SOMMET,
    fragmentShader: TAPIS,
    defines,
    uniforms: {
      ...communs,
      uLocale: { value: identite },
      uTapis: { value: new THREE.Vector2(tapisL, tapisP) },
      uAlbedoSol: { value: o.albedoSol ?? 1.1 },
      uRefletSol: { value: o.refletSol ?? 2.4 },
      uRugositeSol: { value: 0.3 },
      uTeinteSol: { value: new THREE.Vector3(...(o.teinteSol ?? [1, 0.72, 0.52])) },
      uNappe: { value: new THREE.Vector4(o.nappe ?? 0.05, 0.35, 1.5, o.nappeLargeur ?? 7.5) },
      uBloc: { value: new THREE.Vector2(demiLargeur, profondeur) },
    },
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })

  const groupe = new THREE.Group()
  const courbe = o.palier === "high" ? 56 : 32
  const biseau = o.biseau ?? 0.022

  const geoBloc = extruder([blocPorte(demiLargeur, hauteur, rayon, hautArche, courbe)], { profondeur, biseau })
  const bloc = new THREE.Mesh(geoBloc, matBloc)

  const jeu = 0.012
  const geoBattant = extruder([arcDePorte(rayon - jeu, hautArche - jeu, courbe)], { profondeur: 0.075, biseau: 0.02 })
  geoBattant.translate(rayon, 0.008, 0)
  const battant = new THREE.Mesh(geoBattant, matBattant)
  battant.position.x = -rayon
  battant.visible = o.battant !== false

  const geoBouton = new THREE.SphereGeometry(0.05, 28, 20)
  const boutons = [0.05, -0.125].map((z) => {
    const b = new THREE.Mesh(geoBouton, matBouton)
    b.position.set(2 * rayon - 0.13, hautArche * 0.47, z)
    battant.add(b)
    return b
  })

  const geoFond = new THREE.PlaneGeometry(2 * rayon + 0.06, hautArche + 0.04)
  geoFond.translate(0, (hautArche + 0.04) / 2 - 0.01, -recul)
  const fond = new THREE.Mesh(geoFond, matFond)

  const arriere = 5
  const geoTapis = new THREE.PlaneGeometry(2 * tapisL, tapisP + arriere)
  geoTapis.rotateX(-Math.PI / 2)
  geoTapis.translate(0, 0, (tapisP - arriere) / 2)
  const tapis = new THREE.Mesh(geoTapis, matTapis)
  tapis.renderOrder = 2

  groupe.add(bloc, battant, fond, tapis)

  const camLocale = new THREE.Vector3()
  const etat = { angle: 1.2 }

  return {
    groupe,
    bloc,
    battant,
    fond,
    tapis,
    etat,
    communs,
    matBloc,
    matBattant,
    matFond,
    matTapis,
    dimensions: { rayon, hautArche, demiLargeur, hauteur, profondeur, recul },
    /** À appeler avant chaque rendu : angle du battant (radians) et position de la caméra. */
    maj(angle: number, camera: THREE.Camera) {
      etat.angle = angle
      communs.uAngle.value.set(Math.cos(angle), Math.sin(angle))
      battant.rotation.y = -angle
      battant.updateMatrix()
      matriceBattant.copy(battant.matrix)
      groupe.updateMatrixWorld(true)
      camLocale.setFromMatrixPosition(camera.matrixWorld)
      communs.uCam.value.copy(groupe.worldToLocal(camLocale))
      ;(matBouton.uniforms.uLocale.value as THREE.Matrix4).copy(battant.matrix).multiply(boutons[0].matrix)
    },
    /** Place une image derrière la porte ; la lumière au sol prend ses couleurs. */
    poserImage(texture: THREE.Texture, eclat = 1) {
      const image = texture.image as HTMLImageElement | ImageBitmap
      const forme = image.width / image.height / ((2 * rayon) / hautArche)
      const zoom = 0.94
      communs.uImage.value = texture
      communs.uCadrage.value.set(Math.min(1, 1 / forme) * zoom, Math.min(1, forme) * zoom, 0, 0)
      communs.uAvecImage.value = 1
      const l = 24
      const h = 32
      const toile = document.createElement("canvas")
      toile.width = l
      toile.height = h
      const ctx = toile.getContext("2d", { willReadFrequently: true })!
      ctx.drawImage(image, 0, 0, l, h)
      const pixels = ctx.getImageData(0, 0, l, h).data
      const c = new THREE.Color()
      points.forEach((p, i) => {
        const somme = communs.uEchC.value[i].set(0, 0, 0)
        const cx = (((p.x / rayon) * communs.uCadrage.value.x) * 0.5 + 0.5) * l
        const cy = (1 - (((p.y / hautArche) * 2 - 1) * communs.uCadrage.value.y * 0.5 + 0.5)) * h
        let n = 0
        for (let y = Math.max(0, Math.floor(cy - 3)); y < Math.min(h, cy + 3); y++)
          for (let x = Math.max(0, Math.floor(cx - 3)); x < Math.min(l, cx + 3); x++) {
            const k = (y * l + x) * 4
            c.setRGB(pixels[k] / 255, pixels[k + 1] / 255, pixels[k + 2] / 255, THREE.SRGBColorSpace)
            somme.x += c.r
            somme.y += c.g
            somme.z += c.b
            n++
          }
        somme.multiplyScalar(eclat / Math.max(1, n))
      })
    },
    liberer() {
      for (const g of [geoBloc, geoBattant, geoBouton, geoFond, geoTapis]) g.dispose()
      for (const m of [matBloc, matBattant, matBouton, matFond, matTapis]) m.dispose()
      degrade.dispose()
      vide.dispose()
    },
  }
}

export type Porte = ReturnType<typeof creerPorte>
