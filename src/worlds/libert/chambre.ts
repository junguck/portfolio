import * as THREE from "three"
import { creerMatieres, type Communs, type Palier } from "./lumiere"

/** Chambre bleue sans coins : un fond, un sol qui s'y confond, et le trait de lumière qui imprime. */
export function creerChambre(palier: Palier, communs: Communs) {
  const triangle = new THREE.BufferGeometry()
  triangle.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const fond = creerMatieres(
    palier,
    communs,
    {},
    /* glsl */ `
    void main() {
      vP = vec3(0.0); vN = vec3(0.0, 1.0, 0.0);
      gl_Position = vec4(position.xy, 0.0, 1.0);
      vEcran = gl_Position.xyw;
    }`,
    /* glsl */ `void main() { gl_FragColor = vec4(fond(vEcran.xy / vEcran.z), 1.0); }`,
    { depthTest: false, depthWrite: false },
  )
  const plan = new THREE.PlaneGeometry(130, 130)
  plan.rotateX(-Math.PI / 2)
  const sol = creerMatieres(
    palier,
    communs,
    {},
    /* glsl */ `void main() { projeter(position, vec3(0.0, 1.0, 0.0)); }`,
    /* glsl */ `
    uniform vec4 uContact;
    uniform float uContactForce;
    void main() {
      vec3 v = normalize(cameraPosition - vP);
      vec3 c = fond(vEcran.xy / vEcran.z);
      float o = ombrage(vP, 0.004);
      c *= mix(vec3(0.20, 0.24, 0.42), vec3(1.0), o);
      vec2 k = max(abs(vP.xz - uContact.xy) - uContact.zw, 0.0);
      c *= 1.0 - uContactForce * exp(-length(k) * 3.4);
      // Sol satiné : le trait rose s'y reflète, étiré
      if (uBarreForce > 0.0) {
        vec3 r = reflect(-v, vec3(0.0, 1.0, 0.0));
        float t = (uBarre.z - vP.z) / min(r.z, -0.02);
        vec3 h = vP + r * t;
        float bout = 1.0 - smoothstep(uBarre.w * 0.6, uBarre.w * 1.15, abs(h.x - uBarre.x));
        float d = (h.y - uBarre.y) / 0.55;
        c += uBarreCouleur * uBarreForce * 0.10 * bout * exp(-d * d) * step(0.0, t);
      }
      c += foyer(vP, vec3(0.0, 1.0, 0.0), 0.0) * vec3(0.16, 0.12, 0.10);
      gl_FragColor = vec4(c, 1.0);
    }`,
  )
  const ruban = new THREE.PlaneGeometry(2, 2)
  const trait = creerMatieres(
    palier,
    communs,
    {},
    /* glsl */ `
    varying vec2 vLigne;
    uniform vec4 uBarre;
    void main() {
      vLigne = position.xy * vec2(uBarre.w + 0.5, 0.75);
      projeter(vec3(uBarre.x + vLigne.x, uBarre.y + vLigne.y, uBarre.z), vec3(0.0, 0.0, 1.0));
    }`,
    /* glsl */ `
    varying vec2 vLigne;
    void main() {
      float bord = max(abs(vLigne.x) - uBarre.w, 0.0);
      float d = length(vec2(bord, vLigne.y));
      float px = max(fwidth(vLigne.y), 0.004);
      float coeur = 1.0 - smoothstep(0.010, 0.010 + px, d);
      float voile = 0.012 / (d + 0.02) - 0.0156;
      voile = max(voile, 0.0) * smoothstep(0.75, 0.2, abs(vLigne.y)) * (1.0 - smoothstep(0.0, 0.5, bord));
      vec3 c = uBarreCouleur * voile * 1.5 + mix(uBarreCouleur, vec3(1.0), 0.72) * coeur * 2.6;
      gl_FragColor = vec4(c * uBarreForce, 1.0);
    }`,
    { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false },
  )
  const maillages = [new THREE.Mesh(triangle, fond.rendu), new THREE.Mesh(plan, sol.rendu), new THREE.Mesh(ruban, trait.rendu)]
  maillages.forEach((m, i) => {
    m.frustumCulled = false
    m.renderOrder = [-100, -50, 50][i]
  })
  return {
    maillages,
    trait: maillages[2],
    liberer() {
      for (const g of [triangle, plan, ruban]) g.dispose()
      for (const m of [fond, sol, trait]) {
        m.rendu.dispose()
        m.ombre.dispose()
      }
    },
  }
}
