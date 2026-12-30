import * as THREE from "three"
import { creerDegrade, lineaire } from "../moteur/couleurs"
import { poserCamera } from "../moteur/camera"
import { arcDePorte, extruder, rectangleArrondi } from "../moteur/formes"
import { BASE, BOITES } from "../moteur/glsl"
import { borner, creerTrajet, lisser, tendre, type Ressort } from "../moteur/outils"
import type { Palier, Tableau } from "../moteur/types"
import { signaux } from "../signaux"

// La bulle, dans son propre repère : bas de l'arche en y = SEUIL, façade en z = 0.
const SEUIL = 1.52
const R = 0.47
const H = 2.08
const FOND = 0.36
const CENTRE = 2.55
const COTE = 3.2

const COMMUN = /* glsl */ `
  uniform sampler2D uDegrade;
  uniform float uForce;
  float sdSeuil(vec2 p) { return max(sdArche(vec2(p.x, p.y - ${SEUIL.toFixed(2)}), ${R.toFixed(2)}, ${H.toFixed(2)}), ${SEUIL.toFixed(2)} - p.y); }
  vec3 lueur(float y) { return textureLod(uDegrade, vec2(0.5, clamp((y - ${SEUIL.toFixed(2)}) / ${H.toFixed(2)}, 0.004, 0.996)), 0.0).rgb * uForce; }
`

/** Affiche 4 : « Ton projet commence par un message. » Une bulle blanche percée d'une porte, qui réagit quand on écrit. */
export function creerBulle(palier: Palier): Tableau {
  const haute = palier === "high"
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0, 0, 0)
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120)
  const degrade = creerDegrade()
  const communs = { uDegrade: { value: degrade as THREE.Texture }, uForce: { value: 1 } }

  const boites = [
    { c: [-6, 6, 7], u: [2.4, 0, 1.8], v: [0, 2.2, -1.2], l: "#fff6ec", f: 8, flou: 1.6 },
    { c: [5.4, 2.2, -2.2], u: [0, 0, 2], v: [0, 2.4, 0], l: "#ff6a26", f: 9, flou: 0.8 },
    { c: [1, 8, 1], u: [3, 0, 0], v: [0, 0, -2], l: "#ffffff", f: 0.9, flou: 1.2 },
  ]
  const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2])
  const matBulle = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 vP;
      varying vec3 vN;
      varying vec3 vL;
      void main() {
        vec4 m = modelMatrix * vec4(position, 1.0);
        vL = position;
        vP = m.xyz;
        vN = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * m;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vP;
      varying vec3 vN;
      varying vec3 vL;
      ${BASE}
      ${BOITES}
      ${COMMUN}
      void main() {
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vP);
        vec3 R = reflect(-V, N);
        vec3 albedo = vec3(0.86, 0.82, 0.77);
        vec3 c = albedo * (diffusBoites(vP, N) * 0.98 + vec3(0.05, 0.048, 0.05));
        c += refletBoites(vP, R, 0.45) * schlick(0.04, sat(dot(N, V)), 0.35) * 0.5;
        float d = sdSeuil(vL.xy);
        // Parois de l'arche : elles baignent dans la lumière du fond
        float paroi = smoothstep(0.03, -0.01, d) * smoothstep(0.0, -0.08, vL.z);
        c = mix(c, lueur(vL.y) * (0.55 + 0.45 * smoothstep(0.0, -${FOND.toFixed(2)}, vL.z)) * vec3(0.95, 0.8, 0.72) + c * 0.18, paroi);
        // La lumière déborde un peu sur la façade, et le sol orange remonte par le bas
        c += lueur(vL.y) * exp(-max(d, 0.0) / 0.1) * 0.16 * (1.0 - paroi);
        c += albedo * vec3(1.0, 0.24, 0.07) * 0.28 * uForce * exp(-vP.y * 1.1) * sat(0.55 - N.y);
        gl_FragColor = vec4(c, 1.0);
      }
    `,
    defines: { NB_BOITES: boites.length },
    uniforms: {
      ...communs,
      uBoiteC: { value: boites.map((b) => v3(b.c)) },
      uBoiteU: { value: boites.map((b) => v3(b.u)) },
      uBoiteV: { value: boites.map((b) => v3(b.v)) },
      uBoiteL: { value: boites.map((b) => lineaire(b.l).multiplyScalar(b.f)) },
      uBoiteF: { value: boites.map((b) => b.flou) },
    },
  })

  const pas = haute ? 40 : 24
  const arche = arcDePorte(R, H, pas).map(([x, y]): [number, number] => [x, y + SEUIL])
  const geoCorps = extruder([rectangleArrondi(COTE, COTE, 0.82, 0, CENTRE, haute ? 20 : 12), arche], { profondeur: 0.66, biseau: 0.075, segments: haute ? 6 : 4 })
  const geoQueue = extruder([[[-1.02, 1.12], [-1.34, 0.02], [-0.12, 1.12]]], { profondeur: 0.34, biseau: 0.02, segments: 3, z: -0.1 })
  const geoFond = new THREE.PlaneGeometry(2 * R + 0.1, H + 0.1)
  geoFond.translate(0, SEUIL + H / 2, -FOND)
  const matFond = new THREE.ShaderMaterial({
    vertexShader: "varying float vY; void main() { vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying float vY; ${BASE} ${COMMUN} void main() { gl_FragColor = vec4(lueur(vY), 1.0); }`,
    uniforms: communs,
  })
  const bulle = new THREE.Group()
  bulle.add(new THREE.Mesh(geoCorps, matBulle), new THREE.Mesh(geoQueue, matBulle), new THREE.Mesh(geoFond, matFond))
  scene.add(bulle)

  const inverse = new THREE.Matrix4()
  const matSol = new THREE.ShaderMaterial({
    vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      varying vec3 vP;
      uniform mat4 uInverse;
      ${BASE}
      ${COMMUN}
      void main() {
        vec3 V = normalize(cameraPosition - vP);
        vec3 T = normalize(vec3(V.x, 0.0, V.z));
        float v = (vP.z + 0.1) / 2.1;
        float h = vP.x / 6.0;
        vec3 c = vec3(0.05, 0.047, 0.046) * exp(-v * v - h * h);
        c *= 1.0 - 0.85 * exp(-length(vP.xz - vec2(-1.3, -0.25)) / 0.22);
        c *= 1.0 - 0.45 * exp(-sdRect(vP.xz - vec2(0.0, -0.33), vec2(1.3, 0.1)) / 0.5);
        // Reflet flou de la bulle et de sa porte
        vec3 reflet = vec3(0.0);
        float poids = 0.0;
        vec3 O = (uInverse * vec4(vP, 1.0)).xyz;
        for (int i = 0; i < NB; i++) {
          float e = (float(i) + 0.5) / float(NB) * 2.0 - 1.0;
          float g = exp(-2.2 * e * e);
          vec3 R = mat3(uInverse) * reflect(-V, normalize(vec3(0.0, 1.0, 0.0) + T * e * 0.42));
          poids += g;
          if (R.z > -1e-3 || O.z < 0.0) continue;
          float t = -O.z / R.z;
          vec2 q = (O + R * t).xy;
          float s = 0.3 * t + 0.02;
          float porte = adoucir(sdSeuil(q), s);
          float corps = adoucir(sdRect(q - vec2(0.0, ${CENTRE.toFixed(2)}), vec2(0.78)) - 0.82, s);
          reflet += g * (lueur(q.y) * porte * 9.0 + vec3(0.55, 0.42, 0.33) * corps * (1.0 - porte));
        }
        c += reflet / poids * schlick(0.05, sat(V.y), 0.3) * smoothstep(9.0, 2.0, length(vP.xz));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
    defines: { NB: haute ? 10 : 6 },
    uniforms: { ...communs, uInverse: { value: inverse } },
  })
  const geoSol = new THREE.PlaneGeometry(50, 40)
  geoSol.rotateX(-Math.PI / 2)
  scene.add(new THREE.Mesh(geoSol, matSol))

  const large = creerTrajet([
    { p: 0, pos: [-1.5, 1.1, 10.4], vers: [0, 2.1, 0], fov: 30, dx: 0.48 },
    { p: 1, pos: [-1.5, 1.1, 10.4], vers: [0, 2.1, 0], fov: 30, dx: 0.48 },
  ])
  const haut = creerTrajet([
    { p: 0, pos: [-1.4, 1.1, 12.8], vers: [0, 2.1, 0], fov: 32, dy: -0.3 },
    { p: 1, pos: [-1.4, 1.1, 12.8], vers: [0, 2.1, 0], fov: 32, dy: -0.3 },
  ])
  const lacet: Ressort = { x: 0, v: 0 }
  const tangage: Ressort = { x: 0, v: 0 }
  const eclat: Ressort = { x: 1, v: 0 }
  let vues = signaux.frappe

  return {
    scene,
    camera,
    halo: 1.1,
    // Ici p se compte en hauteurs d'écran : −1 quand la bulle entre par le bas, 0 quand la section est en place.
    maj(p, { cadre, souris, temps, dt }) {
      const s = (cadre.portrait ? haut : large)(0)
      // Sur téléphone la bulle suit la page : elle monte avec le texte.
      if (cadre.portrait) s[8] += p * 2
      poserCamera(camera, s, cadre)
      if (signaux.frappe !== vues) {
        vues = signaux.frappe
        eclat.v += 1.6
        tangage.v += 0.16 * (vues % 2 ? 1 : -1)
      }
      const arrivee = lisser(-0.9, 0, p)
      tendre(lacet, souris.x * 0.2 * souris.vif + Math.sin(temps * 0.5) * 0.035 - (1 - arrivee) * 0.7, 30, 7, dt)
      tendre(tangage, Math.sin(temps * 0.4) * 0.012, 60, 7, dt)
      tendre(eclat, 1, 40, 8, dt)
      bulle.rotation.set(0, lacet.x, tangage.x)
      bulle.updateMatrixWorld(true)
      inverse.copy(bulle.matrixWorld).invert()
      communs.uForce.value = borner(eclat.x, 0.8, 1.7)
    },
    liberer() {
      for (const g of [geoCorps, geoQueue, geoFond, geoSol]) g.dispose()
      for (const m of [matBulle, matFond, matSol]) m.dispose()
      degrade.dispose()
    },
  }
}
