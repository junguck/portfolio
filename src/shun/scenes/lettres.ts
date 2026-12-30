import * as THREE from "three"
import { GLYPHS } from "../../ui/glyphs"
import { poserCamera } from "../moteur/camera"
import { lineaire, ORANGE } from "../moteur/couleurs"
import { extruder, lireTrace } from "../moteur/formes"
import { BASE, BOITES, MOT } from "../moteur/glsl"
import { creerTrajet, lisser, type Plan } from "../moteur/outils"
import type { Palier, Tableau } from "../moteur/types"

const DEMI_PROF = 1.35
const PAS = 3.58
const DEMI_MOT = 6.79

const SOMMET = /* glsl */ `
  varying vec3 vP;
  varying vec3 vN;
  void main() {
    vec4 monde = modelMatrix * vec4(position, 1.0);
    vP = monde.xyz;
    vN = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * monde;
  }
`

const DECOR = /* glsl */ `
  uniform vec3 uCiel;
  uniform vec3 uSolClair;
  uniform vec3 uSolOmbre;
  uniform vec3 uSoleil;
`

/** Affiche 2 : « On ne fait pas que des sites. » Un monde orange, le mot « shun » grand comme un immeuble. */
export function creerLettres(palier: Palier): Tableau {
  const haute = palier === "high"
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(ORANGE)
  const camera = new THREE.PerspectiveCamera(50, 1, 0.06, 400)

  const soleil = new THREE.Vector3(-0.3, 0.42, 0.9).normalize()
  const communs = {
    uCiel: { value: lineaire(ORANGE) },
    uSolClair: { value: lineaire("#FF9A52") },
    uSolOmbre: { value: lineaire("#E23C08") },
    uSoleil: { value: soleil },
    uDemiProf: { value: DEMI_PROF },
  }

  // Panneaux blancs hors champ : ce sont eux que le satin noir reflète.
  const boites = [
    { c: [-20, 15, 18], u: [0, 0, 13], v: [0, 7, 0], l: "#fff0e6", f: 15, flou: 3 },
    { c: [2, 26, 4], u: [13, 0, 0], v: [0, 0, -7], l: "#ffe9dc", f: 4, flou: 4 },
    { c: [24, 9, 12], u: [0, 0, -6], v: [0, 6, 0], l: "#ffd9c4", f: 2.4, flou: 3 },
  ]
  const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2])
  const uniformesBoites = {
    uBoiteC: { value: boites.map((b) => v3(b.c)) },
    uBoiteU: { value: boites.map((b) => v3(b.u)) },
    uBoiteV: { value: boites.map((b) => v3(b.v)) },
    uBoiteL: { value: boites.map((b) => lineaire(b.l).multiplyScalar(b.f)) },
    uBoiteF: { value: boites.map((b) => b.flou) },
  }

  const matLettres = new THREE.ShaderMaterial({
    vertexShader: SOMMET,
    fragmentShader: /* glsl */ `
      varying vec3 vP;
      varying vec3 vN;
      ${DECOR}
      ${BASE}
      ${BOITES}
      ${MOT}
      void main() {
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vP);
        float nv = sat(dot(N, V));
        vec3 R = reflect(-V, N);
        vec3 P = vP + N * 0.03;

        // Reflet : ciel, sol, panneaux, et l'ombre des lettres voisines
        float vue = degage(P, R, 2.6, 0.12, 9.0, PAS_REFLET);
        vec3 horizon = uCiel * mix(vec3(0.75, 0.95, 1.0), vec3(1.0), smoothstep(-0.25, 0.2, R.y));
        vec3 spec = (horizon * 0.9 + refletBoites(P, R, 0.34)) * vue;

        // Occlusion : une seule prise longue le long de la normale suffit pour des formes aussi simples
        float creux = sat(sdMot(P + N * 0.5) / 0.5) * 0.45 + sat(sdMot(P + N * 1.4) / 1.4) * 0.55;
        float lumiere = sat(dot(N, uSoleil));
        if (lumiere > 0.0) lumiere *= degage(P, uSoleil, 5.0, 0.1, 14.0, PAS_SOLEIL);

        vec3 rebond = mix(uSolClair, uCiel, sat(N.y * 0.5 + 0.5)) * creux * (0.55 + 0.45 * exp(-max(vP.y, 0.0) * 0.5));
        vec3 albedo = vec3(0.022, 0.016, 0.015);
        vec3 c = albedo * (rebond * 1.1 + vec3(1.0, 0.9, 0.82) * lumiere * 1.8);
        c += spec * schlick(0.045, nv, 0.3);
        gl_FragColor = vec4(c, 1.0);
      }
    `,
    defines: { NB_BOITES: boites.length, PAS_REFLET: haute ? 16 : 8, PAS_SOLEIL: haute ? 18 : 8 },
    uniforms: { ...communs, ...uniformesBoites },
  })

  const geometries = ["s", "h", "u", "n"].map((lettre, i) => {
    const g = extruder(lireTrace(GLYPHS[lettre].d, 0.01, haute ? 20 : 12), { profondeur: 2 * DEMI_PROF, biseau: 0.055, segments: haute ? 5 : 3, z: DEMI_PROF })
    g.translate(i * PAS - DEMI_MOT, 0, 0)
    scene.add(new THREE.Mesh(g, matLettres))
    return g
  })

  const matSol = new THREE.ShaderMaterial({
    vertexShader: SOMMET,
    fragmentShader: /* glsl */ `
      varying vec3 vP;
      varying vec3 vN;
      ${DECOR}
      ${BASE}
      ${MOT}
      void main() {
        vec3 P = vec3(vP.x, 0.0, vP.z);
        float loin = length(vP.xz - cameraPosition.xz);
        float ombre = degage(P, uSoleil, 7.0, 0.05, 19.0, PAS_OMBRE);
        // Assise : le pied des lettres s'assombrit au contact du sol
        float pied = 1.0 - 0.55 * exp(-max(sdMot(P + vec3(0.0, 0.15, 0.0)), 0.0) / 0.35);
        vec3 c = mix(uSolOmbre, uSolClair, ombre);
        c = mix(uSolOmbre * vec3(0.72, 0.4, 0.3), c, pied);
        c = mix(c, uCiel, smoothstep(26.0, 120.0, loin));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
    defines: { PAS_OMBRE: haute ? 44 : 22 },
    uniforms: communs,
  })
  const geoSol = new THREE.PlaneGeometry(700, 700)
  geoSol.rotateX(-Math.PI / 2)
  scene.add(new THREE.Mesh(geoSol, matSol))

  // On arrive d'en haut : l'ombre écrit « shun » sur le sol. Puis on plonge au pied des lettres.
  // L'arche du « n » est aussi une porte : la nuit apparaît derrière.
  const matPassage = new THREE.ShaderMaterial({
    vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D uPortail; uniform float uMelange; uniform vec2 uTaille; void main() { gl_FragColor = vec4(texture2D(uPortail, gl_FragCoord.xy / uTaille).rgb, uMelange); }",
    uniforms: { uPortail: { value: null as THREE.Texture | null }, uMelange: { value: 0 }, uTaille: { value: new THREE.Vector2(1, 1) } },
    transparent: true,
    side: THREE.DoubleSide,
  })
  const geoPassage = new THREE.PlaneGeometry(1.7, 4.04)
  geoPassage.translate(5.37, 2.02, DEMI_PROF - 0.08)
  const passage = new THREE.Mesh(geoPassage, matPassage)
  scene.add(passage)

  const large: Plan[] = [
    { p: -0.3, pos: [0, 58, 34], vers: [0, 0, -5], fov: 34 },
    { p: 0, pos: [0, 28, 17], vers: [0, 0, -4.6], fov: 34 },
    { p: 0.06, pos: [1.2, 25, 17], vers: [0, 0.4, -4], fov: 35 },
    { p: 0.2, pos: [9.3, 0.7, 6], vers: [0.2, 2.9, -0.9], fov: 58, dx: 0.36, dy: -0.16, roulis: -0.06 },
    { p: 0.4, pos: [8.7, 0.62, 5.5], vers: [0, 3, -0.9], fov: 58, dx: 0.33, dy: -0.16, roulis: -0.06 },
    { p: 0.56, pos: [3.58, 1.5, 3.4], vers: [3.5, 2, -4], fov: 62 },
    { p: 0.68, pos: [3.6, 1.7, -3.6], vers: [2.4, 2, -10], fov: 62 },
    { p: 0.82, pos: [6.4, 1.9, -9], vers: [5.4, 2, 0], fov: 50 },
    { p: 1, pos: [5.37, 1.7, 1.18], vers: [5.37, 1.7, 6], fov: 50 },
  ]
  const haut: Plan[] = [
    { p: -0.3, pos: [0, 86, 48], vers: [0, 0, -5], fov: 38 },
    { p: 0, pos: [0, 58, 34], vers: [0, 0, -5.4], fov: 38 },
    { p: 0.07, pos: [1.4, 54, 34], vers: [0, 0.4, -4.6], fov: 40 },
    { p: 0.2, pos: [9.7, 0.6, 5.2], vers: [1.8, 4.4, -0.6], fov: 76, dx: 0.1, dy: -0.22, roulis: -0.12 },
    { p: 0.4, pos: [9.2, 0.6, 4.8], vers: [1.6, 4.5, -0.6], fov: 76, dx: 0.1, dy: -0.22, roulis: -0.12 },
    { p: 0.56, pos: [3.58, 1.5, 3.4], vers: [3.5, 2.2, -4], fov: 74 },
    { p: 0.68, pos: [3.6, 1.7, -3.6], vers: [2.4, 2, -10], fov: 74 },
    { p: 0.82, pos: [6, 1.9, -11], vers: [5.4, 2, 0], fov: 60 },
    { p: 1, pos: [5.37, 1.7, 1.18], vers: [5.37, 1.7, 6], fov: 60 },
  ]
  const trajets = { large: creerTrajet(large), haut: creerTrajet(haut) }

  const tableau: Tableau = {
    scene,
    camera,
    halo: 0.6,
    portail: { texture: null, melange: 0 },
    maj(p, { cadre, souris, temps }) {
      const s = (cadre.portrait ? trajets.haut : trajets.large)(p)
      const calme = 1 - lisser(0.4, 0.5, p)
      s[0] += (souris.x * 0.5 + Math.sin(temps * 0.21) * 0.08) * calme
      s[1] += (souris.y * 0.25 + Math.sin(temps * 0.17) * 0.05) * calme
      poserCamera(camera, s, cadre)
      const texture = tableau.portail!.texture
      passage.visible = texture !== null && p > 0.7
      matPassage.uniforms.uPortail.value = texture
      matPassage.uniforms.uMelange.value = lisser(0.7, 0.84, p)
      ;(matPassage.uniforms.uTaille.value as THREE.Vector2).set(cadre.pl, cadre.ph)
    },
    liberer() {
      geoPassage.dispose()
      matPassage.dispose()
      for (const g of geometries) g.dispose()
      geoSol.dispose()
      matLettres.dispose()
      matSol.dispose()
    },
  }
  return tableau
}
