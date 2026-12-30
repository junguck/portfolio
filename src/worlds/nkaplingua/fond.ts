import * as THREE from "three"
import { glslCommun, glslLumiere, type Communs } from "./commun.ts"

/** Le noir vert du monde : un dégradé doux, plus clair derrière le sujet, tramé contre les bandes. */
export function creerFond(communs: Communs) {
  const geometrie = new THREE.BufferGeometry()
  geometrie.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const materiau = new THREE.ShaderMaterial({
    uniforms: {
      ...communs,
      uHalo: { value: new THREE.Vector4(0, 0, 0.9, 1) },
      uAspect: { value: 1.6 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vE;
      void main() { vE = position.xy; gl_Position = vec4(position.xy, 0.9999, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${glslCommun}
      ${glslLumiere}
      uniform vec4 uHalo;   // centre, rayon, force
      uniform float uAspect;
      varying vec2 vE;
      void main() {
        vec2 e = vec2((vE.x - uHalo.x) * uAspect, vE.y - uHalo.y) / uHalo.z;
        float h = exp(-dot(e, e) * 1.1);
        // valeurs compensées pour le pied de la courbe « Neutral »
        vec3 bas = vec3(0.0105, 0.0175, 0.0165);
        vec3 haut = vec3(0.0200, 0.0560, 0.0480);
        vec3 c = mix(bas, haut, h * uHalo.w);
        c *= mix(1.0, ombreTexte(vec4(vE, 0.0, 1.0)), 0.55);
        vec2 o = vec2(vE.x * uAspect, vE.y * 0.82);
        float r2 = dot(o, o);
        // la lueur de la porte : le dégradé des affiches Shun, du brun nuit à la crème
        float i = min(uPorte, 1.0) * exp(0.12 - 1.08 * sqrt(r2 + 0.0123));
        vec3 l = mix(vec3(0.0), vec3(0.20, 0.017, 0.003), smoothstep(0.03, 0.30, i));
        l = mix(l, vec3(0.823, 0.046, 0.003), smoothstep(0.24, 0.58, i));
        l = mix(l, vec3(1.0, 0.100, 0.010), smoothstep(0.55, 0.74, i));
        l = mix(l, vec3(1.0, 0.235, 0.050), smoothstep(0.72, 0.88, i));
        l = mix(l, vec3(1.35, 0.95, 0.60), smoothstep(0.84, 1.02, i));
        c = c * (1.0 - smoothstep(0.02, 0.35, i)) + l;
        c += (hasard2(gl_FragCoord.xy) - 0.5) * 0.0022;
        gl_FragColor = vec4(max(c, 0.0), 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  })
  const objet = new THREE.Mesh(geometrie, materiau)
  objet.frustumCulled = false
  objet.renderOrder = -10
  return { objet, materiau }
}
