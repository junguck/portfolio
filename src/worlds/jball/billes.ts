import * as THREE from "three"
import { GLSL_BASE, GLSL_LUMIERE, type Uniformes } from "./lumiere"
import { NB } from "./physique"

/**
 * Les seize billes. Chaque pixel recalcule la sphère exacte : silhouette parfaite, flou de bougé et
 * flou de mise au point intégrés par le calcul, reflets lancés dans la salle.
 */
export function creerBilles(U: Uniformes, haut: boolean) {
  const sphere = new THREE.IcosahedronGeometry(1, haut ? 14 : 8)
  const geometrie = new THREE.InstancedBufferGeometry()
  geometrie.setAttribute("position", sphere.getAttribute("position"))
  const rang = new THREE.InstancedBufferAttribute(new Float32Array(NB), 1)
  rang.setUsage(THREE.DynamicDrawUsage)
  geometrie.setAttribute("aRang", rang)
  geometrie.instanceCount = NB
  const materiau = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { ...U },
    vertexShader: /* glsl */ `
      ${GLSL_BASE}
      attribute float aRang;
      flat varying int vI;
      flat varying vec3 vC;
      flat varying vec4 vD;
      varying vec3 vP;
      varying vec3 vE;
      void main() {
        int i = int(aRang + 0.5);
        vI = i;
        vC = uBille[i].xyz;
        vD = uMouv[i];
        float marge = 0.004 + vD.w + 2.0 * uPixel * distance(cameraPosition, vC);
        vec3 p = vC + position * (1.0 + marge) * uBille[i].w + vD.xyz * (dot(position, vD.xyz) > 0.0 ? 0.5 : -0.5);
        vP = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        vE = gl_Position.xyw;
      }`,
    fragmentShader: /* glsl */ `
      ${GLSL_BASE}
      #define CELLULE ${haut ? "512.0" : "256.0"}
      ${GLSL_LUMIERE}
      flat varying int vI;
      flat varying vec3 vC;
      flat varying vec4 vD;
      varying vec3 vP;
      varying vec3 vE;
      void main() {
        vec3 ro = cameraPosition;
        vec3 rd = normalize(vP - ro);
        vec3 oc = vC - ro;
        vec3 h = oc - rd * dot(oc, rd);
        vec3 k = vD.xyz - rd * dot(vD.xyz, rd);
        float pose = 1.0, s = 0.0;
        float A = dot(k, k);
        if (A > 1e-5) {
          // Part du temps de pose pendant laquelle la bille couvre ce pixel.
          float B = dot(h, k);
          float D = max(B * B - A * (dot(h, h) - 1.0), 0.0);
          float a = clamp((-B - sqrt(D)) / A, -0.5, 0.5), b = clamp((-B + sqrt(D)) / A, -0.5, 0.5);
          pose = b - a;
          s = pose > 0.001 ? 0.5 * (a + b) : clamp(-B / A, -0.5, 0.5);
          pose = max(pose, 0.0);
        }
        vec3 c = vC + vD.xyz * s;
        vec3 p = -(h + k * s);
        float dist = length(vC - ro);
        float px = uPixel * dist;
        float r = length(p);
        float e = 0.8 * px + vD.w;
        float couv = pose * (1.0 - smoothstep(1.0 - e, 1.0 + e, r));
        if (couv < 0.004) discard;
        p *= min(1.0, 0.9992 / max(r, 1e-4));
        vec3 N = normalize(p - rd * sqrt(max(1.0 - dot(p, p), 1e-4)));
        vec3 P = c + N;
        float NV = max(dot(N, -rd), 0.03);

        // Peinture, moyennée sur la rotation pendant la pose.
        float f = clamp(0.7 * px / NV + vD.w, 0.0015, 0.4);
        float angle = length(vD.xz);
        vec3 teinte;
        if (angle > 0.03) {
          vec3 axe = vec3(vD.z, 0.0, -vD.x) / angle;
          teinte = vec3(0.0);
          for (int n = 0; n < 7; n++) {
            float t = -angle * (float(n) / 6.0 - 0.5);
            vec3 m = N * cos(t) + cross(axe, N) * sin(t) + axe * dot(axe, N) * (1.0 - cos(t));
            teinte += motif(tourInverse(uTour[vI], m), vI, f + angle * 0.08);
          }
          teinte /= 7.0;
        } else teinte = motif(tourInverse(uTour[vI], N), vI, f);

        // Voisines : ombre douce et couleur renvoyée.
        float occ = 1.0;
        vec3 renvoi = vec3(0.0);
        for (int j = 0; j < NB; j++) {
          if (j == vI || uBille[j].w < 0.5) continue;
          vec3 v = uBille[j].xyz - P;
          float d2 = dot(v, v);
          float o = max(0.0, dot(N, v) * inversesqrt(d2) + 0.08) / max(d2, 1.0);
          occ *= 1.0 - clamp(o, 0.0, 0.92);
          renvoi += uTeinte[j] * o;
        }
        vec3 E = diffuse(P, N);
        vec3 col = teinte * (E * occ + renvoi * 0.22 * E);

        // Vernis.
        float F = 0.055 + 0.945 * pow(1.0 - NV, 5.0);
        float cone = 0.004 + 1.6 * px / NV + 1.8 * vD.w + angle * 0.35;
        col = col * (1.0 - F) + monde(P, reflect(rd, N), min(cone, 0.6), vI) * F;

        // La laine mord sur le bas de la bille.
        float pied = smoothstep(0.045, 0.0, P.y) * step(0.98, vC.y);
        col = mix(col, TAPIS * recu(P.xz) * 0.8, pied * 0.85);
        gl_FragColor = vec4(finir(col, dist, vE), couv);
      }`,
  })
  const maille = new THREE.Mesh(geometrie, materiau)
  maille.frustumCulled = false
  maille.renderOrder = 10
  const ordre = Array.from({ length: NB }, (_, i) => i)
  const loin = new Float32Array(NB)
  return {
    maille,
    /** Du plus loin au plus près, pour des bords fondus justes. */
    trier(camera: THREE.Camera) {
      for (let i = 0; i < NB; i++) loin[i] = camera.position.distanceToSquared(U.uBille.value[i] as unknown as THREE.Vector3)
      ordre.sort((a, b) => loin[b] - loin[a])
      for (let i = 0; i < NB; i++) rang.setX(i, ordre[i])
      rang.needsUpdate = true
    },
    liberer() {
      sphere.dispose()
      geometrie.dispose()
      materiau.dispose()
    },
  }
}
