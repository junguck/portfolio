import * as THREE from "three"
import { glslCommun, glslCordons, glslLumiere, type Communs } from "./commun.ts"
import { ruban } from "./fils.ts"
import { hasard, langues, PREMIERE } from "./langues.ts"

/** Le duvet du coton : des fibres folles qui accrochent le contre-jour, surtout sur le fil d'or vu de près. */
export function creerDuvet(communs: Communs, tier: "high" | "low") {
  const [proches, autres] = tier === "high" ? [2600, 1600] : [900, 400]
  const nombre = proches + autres
  const racine = new Float32Array(nombre * 4)
  const teinte = new Float32Array(nombre * 3)
  const tirage = hasard(311)
  const couleur = new THREE.Color()
  for (let i = 0; i < nombre; i++) {
    const c = i < proches ? PREMIERE : Math.floor(tirage() * 12)
    const x = i < proches ? -7 + tirage() * 7 : -9 + tirage() * 12
    racine.set([c, x, tirage() * Math.PI * 2, tirage()], i * 4)
    couleur.set(langues[c].couleur).toArray(teinte, i * 3)
  }
  const geometrie = ruban(5)
  geometrie.setAttribute("aRacine", new THREE.InstancedBufferAttribute(racine, 4))
  geometrie.setAttribute("aTeinte", new THREE.InstancedBufferAttribute(teinte, 3))
  geometrie.instanceCount = nombre
  const materiau = new THREE.ShaderMaterial({
    uniforms: { ...communs },
    vertexShader: /* glsl */ `
      ${glslCommun}
      ${glslCordons}
      attribute vec4 aRacine;   // bande, abscisse, angle, tirage
      attribute vec3 aTeinte;
      varying vec3 vC;
      varying float vA;
      varying vec4 vClip;
      void main() {
        float c = aRacine.x, x = aRacine.y, a = aRacine.z, s = aRacine.w, t = position.x;
        vec3 A, T, N, B;
        repere(c, x, A, T, N, B);
        vec3 D = N * cos(a) + B * sin(a), E = B * cos(a) - N * sin(a);
        float l = 0.045 + 0.13 * s * s;
        float sens = fract(s * 17.0) * 2.0 - 1.0;
        vec3 C = A + D * (0.098 + l * 0.42 * sin(t * 2.2)) + T * sens * l * t + E * l * 0.5 * sin(t * 3.0 + s * 9.0);
        vec3 G = normalize(D * 0.92 * cos(t * 2.2) + T * sens + E * 1.5 * cos(t * 3.0 + s * 9.0));
        vec3 V = cameraPosition - C;
        float dist = length(V);
        float r = 0.0011, mini = dist * uPixel * 0.55;
        vec3 P = C + normalize(cross(G, V)) * position.y * max(r, mini);
        vA = min(1.0, r / mini) * (1.0 - 0.75 * t) * smoothstep(0.0, 0.4, bout(c) - x) * smoothstep(0.3, 1.2, x - uFront);
        float jour = pow(clamp(1.0 - abs(dot(D, V / dist)), 0.0, 1.0), 1.5);
        vC = (aTeinte * 0.8 + 0.10) * (0.30 + 0.9 * jour + 0.5 * max(D.y, 0.0));
        gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
        vClip = gl_Position;
      }
    `,
    fragmentShader: /* glsl */ `
      ${glslCommun}
      ${glslLumiere}
      varying vec3 vC;
      varying float vA;
      varying vec4 vClip;
      void main() { gl_FragColor = vec4(vC * ombreTexte(vClip), vA * 0.8); }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const objet = new THREE.Mesh(geometrie, materiau)
  objet.frustumCulled = false
  objet.renderOrder = 3
  return { objet, materiau }
}

/** La corde pincée, vue comme en pose longue : un fuseau de lumière autour du fil d'or. */
export function creerFuseau(communs: Communs) {
  const geometrie = ruban(1)
  geometrie.instanceCount = 1
  const materiau = new THREE.ShaderMaterial({
    uniforms: { ...communs },
    vertexShader: /* glsl */ `
      ${glslCommun}
      ${glslCordons}
      varying vec2 vL;
      varying vec4 vClip;
      void main() {
        vL = vec2(-9.0 + position.x * 12.0, position.y * 0.30);
        vec3 P = vec3(vL.x, bandeY(PREMIERE) + vL.y, -0.13);
        gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
        vClip = gl_Position;
      }
    `,
    fragmentShader: /* glsl */ `
      ${glslCommun}
      ${glslLumiere}
      varying vec2 vL;
      varying vec4 vClip;
      void main() {
        float ventre = abs(cos((vL.x + 3.9) * 1.15));
        float u = vL.y / (0.25 * ventre + 0.012);
        float w = fwidth(vL.y) / (0.25 * ventre + 0.012);
        // un oscillateur passe plus de temps aux extrêmes : la lumière s'y accumule
        float dans = clamp((1.0 - abs(u)) / (w * 1.5) + 0.5, 0.0, 1.0);
        float voile = 0.30 / sqrt(max(1.0 - u * u, 0.004));
        float filets = 0.0;
        float fin = max(0.010, w);
        for (int i = 0; i < 13; i++) {
          float k = (cos(PI * (float(i) + 0.5) / 13.0) - u) / fin;
          filets += exp(-k * k) * 0.010 / fin;
        }
        float f = dans * (0.10 * voile + 0.50 * filets) * smoothstep(0.05, 0.6, ventre);
        gl_FragColor = vec4(vec3(1.0, 0.62, 0.17) * f * 0.55 * uPince * ombreTexte(vClip), 1.0);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const objet = new THREE.Mesh(geometrie, materiau)
  objet.frustumCulled = false
  objet.renderOrder = 2
  return { objet, materiau }
}
