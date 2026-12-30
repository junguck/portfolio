import * as THREE from "three"
import { poserCamera } from "../moteur/camera"
import { pave } from "../moteur/formes"
import { BASE, BOITES } from "../moteur/glsl"
import { creerTrajet, lisser, type Plan } from "../moteur/outils"
import { creerPorte } from "../moteur/porte"
import type { Palier, Tableau } from "../moteur/types"

const RAYON = 4.6
const PORTE = { demiLargeur: 1, hauteur: 2, rayon: 0.6, hautArche: 1.6, profondeur: 0.6, recul: 0.3 }

/** Distances du cadran : douze blocs (repliés en un seul secteur) et la petite porte, tournée comme une aiguille. */
const FORMES = /* glsl */ `
  uniform vec2 uAiguille;
  uniform vec3 uSoleil;
  vec2 tourner(vec2 q) { return vec2(q.x * uAiguille.x - q.y * uAiguille.y, q.x * uAiguille.y + q.y * uAiguille.x); }
  float sdBoite3(vec3 p, vec3 b) {
    vec3 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
  }
  float sdBlocs(vec3 p) {
    float a = atan(p.x, p.z);
    a = mod(a + PI / 12.0, PI / 6.0) - PI / 12.0;
    float r = length(p.xz);
    return sdBoite3(vec3(sin(a) * r, p.y - 0.3, cos(a) * r - ${RAYON.toFixed(2)}), vec3(0.23, 0.3, 0.72));
  }
  float sdPorte(vec3 p) {
    p.xz = tourner(p.xz);
    return max(sdBoite3(p - vec3(0.0, 1.0, -0.3), vec3(1.0, 1.0, 0.3)), -sdArche(p.xy, 0.6, 1.6));
  }
  float degage(vec3 P, vec3 D, float k, float tMax) {
    float res = 1.0;
    float t = 0.03;
    for (int i = 0; i < PAS; i++) {
      vec3 q = P + D * t;
      float d = min(sdBlocs(q), sdPorte(q));
      res = min(res, 0.5 + 0.5 * k * d / t);
      if (res < 0.0) break;
      t += clamp(d, 0.05, 0.7);
      if (t > tMax || q.y > 2.1) break;
    }
    res = sat(res);
    return res * res * (3.0 - 2.0 * res);
  }
`

/** Affiche 3 : « Plus tard n'est pas une date. » La lumière de la porte sert d'aiguille, les ombres tournent. */
export function creerCadran(palier: Palier): Tableau {
  const haute = palier === "high"
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0, 0, 0)
  const camera = new THREE.PerspectiveCamera(34, 1, 0.04, 120)
  const communs = {
    uAiguille: { value: new THREE.Vector2(1, 0) },
    uSoleil: { value: new THREE.Vector3(0, 1, 0) },
  }

  const porte = creerPorte({
    ...PORTE,
    palier,
    battant: false,
    biseau: 0.03,
    tapis: [4, 3],
    nappe: 0,
    albedoSol: 0.7,
    refletSol: 0.3,
    boites: [
      { c: [-4, 8, 2], u: [1.6, 0, 0], v: [0, 0, -1.6], couleur: "#ffffff", force: 9, flou: 0.5 },
      { c: [-7, 5, 6], u: [2, 0, 2], v: [0, 2, 0], couleur: "#fff3e6", force: 3, flou: 1.5 },
    ],
  })
  scene.add(porte.groupe)

  const matSol = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 vP;
      void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vP;
      ${BASE}
      ${FORMES}
      void main() {
        vec3 P = vec3(vP.x, 0.0, vP.z);
        float r = length(P.xz);
        // Mare de lumière sur le cadran, qui tombe vers le noir autour
        float mare = 1.0 / (1.0 + exp((r - 6.7) * 1.05));
        float ombre = degage(P, uSoleil, 6.0, 5.5);
        float proche = min(sdBlocs(P + vec3(0.0, 0.1, 0.0)), sdPorte(P + vec3(0.0, 0.1, 0.0)));
        float pied = 1.0 - 0.6 * exp(-max(proche, 0.0) / 0.16);
        float cote = 0.82 + 0.3 * sat(0.5 + dot(normalize(uSoleil.xz), P.xz) * 0.09);
        vec3 c = vec3(0.72, 0.655, 0.6) * mare * cote * pied * mix(vec3(0.2, 0.2, 0.225), vec3(1.0), ombre);

        // Le faisceau : il sort par l'arrière de la porte et montre l'heure
        vec2 q = tourner(P.xz);
        float z = -q.y - 0.6;
        if (z > -0.2) {
          float demi = 0.55 + max(z, 0.0) * 0.2;
          float e = abs(q.x) / demi;
          float coeur = smoothstep(1.0, 0.0, e);
          float bord = smoothstep(1.5, 0.55, e) * smoothstep(-0.05, 0.1, z);
          vec3 F = vec3(0.0, 0.55, 0.0);
          float portee = 1.0 / (1.0 + z * z * 0.07) * exp(-max(z - 4.0, 0.0) * 0.3);
          vec3 versF = F - P;
          float passe = 1.0;
          for (int i = 1; i < 10; i++) passe = min(passe, smoothstep(-0.02, 0.12, sdBlocs(P + versF * float(i) * 0.05)));
          vec3 teinte = mix(vec3(1.0, 0.09, 0.02), vec3(1.0, 0.72, 0.3), smoothstep(0.0, 0.75, coeur));
          c = mix(c, c * 0.35 + teinte * 1.15, bord * portee * (0.12 + 0.88 * passe) * 0.95);
        }
        gl_FragColor = vec4(c, 1.0);
      }
    `,
    defines: { PAS: haute ? 34 : 18 },
    uniforms: communs,
  })
  const geoSol = new THREE.PlaneGeometry(60, 60)
  geoSol.rotateX(-Math.PI / 2)
  scene.add(new THREE.Mesh(geoSol, matSol))

  const boites = {
    uBoiteC: { value: [new THREE.Vector3(-5, 11, 0), new THREE.Vector3(7, 6, 8)] },
    uBoiteU: { value: [new THREE.Vector3(5, 0, 0), new THREE.Vector3(2, 0, -2)] },
    uBoiteV: { value: [new THREE.Vector3(0, 0, -5), new THREE.Vector3(0, 2, 0)] },
    uBoiteL: { value: [new THREE.Vector3(0.75, 0.74, 0.76), new THREE.Vector3(1.4, 1.3, 1.2)] },
    uBoiteF: { value: [2.5, 1] },
  }
  const matBlocs = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 vP;
      varying vec3 vN;
      void main() {
        vec4 m = modelMatrix * vec4(position, 1.0);
        vP = m.xyz;
        vN = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * m;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vP;
      varying vec3 vN;
      ${BASE}
      ${BOITES}
      ${FORMES}
      void main() {
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vP);
        vec3 R = reflect(-V, N);
        vec3 c = vec3(0.012) * (0.6 + 2.0 * sat(dot(N, uSoleil)));
        c += refletBoites(vP, R, 0.4) * schlick(0.045, sat(dot(N, V)), 0.3);
        c += vec3(0.05, 0.045, 0.042) * exp(-vP.y * 5.0) * sat(0.6 - N.y);
        // Le bloc que l'aiguille désigne prend la couleur de la porte
        vec2 q = tourner(vP.xz);
        float vise = smoothstep(1.9, 0.5, abs(q.x)) * step(q.y, 0.0);
        c += vec3(1.0, 0.16, 0.03) * vise * (0.05 + 1.1 * sat(dot(N, normalize(vec3(0.0, 0.9, 0.0) - vP))));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
    defines: { NB_BOITES: 2, PAS: 1 },
    uniforms: { ...communs, ...boites },
  })
  const geoBloc = pave(0.46, 0.6, 1.44, 0.028)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const bloc = new THREE.Mesh(geoBloc, matBlocs)
    bloc.position.set(Math.sin(a) * RAYON, 0, Math.cos(a) * RAYON)
    bloc.rotation.y = a
    scene.add(bloc)
  }

  // On sort de la lumière par la petite porte, puis on s'élève au-dessus du cadran.
  const sortie: Plan[] = [
    { p: 0, pos: [0, 0.71, -0.22], vers: [0, 0.73, -4], fov: 40 },
    { p: 0.1, pos: [0, 1.15, 4.4], vers: [0, 0.9, -1], fov: 38 },
  ]
  const trajets = {
    large: creerTrajet([
      ...sortie,
      { p: 0.3, pos: [0, 20.4, 9.6], vers: [0, 0, 0.1], fov: 34, dx: 0.44 },
      { p: 1, pos: [0, 19.6, 8.6], vers: [0, 0, 0.1], fov: 34, dx: 0.44 },
    ]),
    haut: creerTrajet([
      ...sortie,
      { p: 0.3, pos: [0, 30, 13], vers: [0, 0, 0], fov: 36, dy: -0.3 },
      { p: 1, pos: [0, 29, 11.8], vers: [0, 0, 0], fov: 36, dy: -0.3 },
    ]),
  }

  return {
    scene,
    camera,
    halo: 0.8,
    maj(p, { cadre, souris, temps }) {
      const s = (cadre.portrait ? trajets.haut : trajets.large)(p)
      const haut = lisser(0.14, 0.32, p)
      s[0] += souris.x * 0.7 * haut
      s[2] -= souris.y * 0.4 * haut
      poserCamera(camera, s, cadre)
      const tour = lisser(0.26, 0.98, p) * Math.PI * 2
      const angle = -tour + Math.sin(temps * 0.5) * 0.015
      porte.groupe.rotation.y = angle
      communs.uAiguille.value.set(Math.cos(angle), Math.sin(angle))
      const azimut = -2.2 - tour + temps * 0.02
      communs.uSoleil.value.set(Math.sin(azimut) * 0.86, 0.5, Math.cos(azimut) * 0.86).normalize()
      porte.maj(0, camera)
    },
    liberer() {
      porte.liberer()
      geoSol.dispose()
      geoBloc.dispose()
      matSol.dispose()
      matBlocs.dispose()
    },
  }
}
