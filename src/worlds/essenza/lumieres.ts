import * as THREE from "three"
import type { Communs, Tier } from "./commun"

const additif = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
} as const

/** Suite pseudo-aléatoire fixe : la même gerbe à chaque visite. */
function tirage(graine: number) {
  let s = graine
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

/** La gerbe de 20:27 : des traits incandescents tirés du col, dont certains éclatent en étoile. */
export function creerGerbe(communs: Communs, tier: Tier) {
  const traits = tier === "high" ? 1300 : 520
  const etoiles = tier === "high" ? 130 : 50
  const branches = 6
  const n = traits + etoiles * branches
  const rnd = tirage(2027)
  const graines = new Float32Array(n * 4)
  const eclats = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) {
    const e = i - traits
    // Les branches d'une étoile partagent la graine de l'étincelle qui les porte.
    if (e >= 0) graines.set(graines.subarray((e / branches | 0) * 4, (e / branches | 0) * 4 + 4), i * 4)
    else graines.set([rnd(), rnd(), rnd(), rnd()], i * 4)
    const a = rnd() * Math.PI * 2
    const z = rnd() * 2 - 1
    const r = Math.sqrt(1 - z * z)
    eclats.set([r * Math.cos(a), r * Math.sin(a), z, e >= 0 ? 1 : 0], i * 4)
  }
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute("graine", new THREE.InstancedBufferAttribute(graines, 4))
  g.setAttribute("eclat", new THREE.InstancedBufferAttribute(eclats, 4))
  g.instanceCount = n
  const uAxe = { value: new THREE.Vector3(0, 1, 0) }
  const matiere = new THREE.ShaderMaterial({
    ...additif,
    side: THREE.DoubleSide,
    uniforms: { ...communs, uAxe },
    vertexShader: /* glsl */ `
      attribute vec4 graine, eclat;
      uniform float uTemps;
      uniform vec4 uEclat;
      uniform vec3 uAxe;
      varying vec2 vQ;
      varying vec3 vC;
      vec4 hasard(vec4 p) {
        p = fract(p * vec4(0.1031, 0.1030, 0.0973, 0.1099));
        p += dot(p, p.wzxy + 33.33);
        return fract((p.xxyz + p.yzzw) * p.zywx);
      }
      vec3 vol(vec3 dir, float v, float t) {
        return dir * v * (1.0 - exp(-2.7 * t)) / 2.7 - vec3(0.0, 1.5, 0.0) * t * t;
      }
      void main() {
        float vie = mix(0.38, 1.15, graine.x);
        float cycle = uTemps / (vie + 0.3) + graine.y;
        float age = fract(cycle) * (vie + 0.3);
        vec4 h = hasard(vec4(graine.xyz * 917.0, floor(cycle) + 7.0));
        float a = 1.42 * pow(h.x, 0.62), b = h.y * 6.28318;
        vec3 X = normalize(cross(uAxe, vec3(0.0, 0.0, 1.0))), Z = cross(X, uAxe);
        vec3 dir = uAxe * cos(a) + (X * cos(b) + Z * sin(b)) * sin(a);
        float v = mix(2.6, 10.5, h.z * h.z);
        vec3 tete, queue;
        float feu, large;
        if (eclat.w < 0.5) {
          float t = min(age, vie), q = max(0.0, t - mix(0.03, 0.075, graine.w));
          tete = vol(dir, v, t);
          queue = vol(dir, v, q);
          feu = age < vie ? 1.0 - 0.75 * age / vie : 0.0;
          large = mix(0.0065, 0.026, graine.w * graine.w * graine.w) ;
        } else {
          float t = max(age - vie, 0.0);
          vec3 c = vol(dir, v, vie);
          tete = c + eclat.xyz * 1.5 * (1.0 - exp(-6.0 * t)) / 6.0 - vec3(0.0, 0.8, 0.0) * t * t;
          queue = c + eclat.xyz * 1.5 * (1.0 - exp(-6.0 * max(t - 0.09, 0.0))) / 6.0;
          feu = age > vie ? 0.9 * (1.0 - t / 0.3) : 0.0;
          large = 0.006;
        }
        large *= mix(0.4, 1.0, feu);
        feu *= step(h.w, uEclat.w * 1.05);
        vec3 p = uEclat.xyz + mix(queue, tete, position.y);
        vec3 cote = normalize(cross(tete - queue + vec3(1e-5), cameraPosition - p));
        p += cote * position.x * large;
        vQ = position.xy;
        vC = mix(vec3(2.6, 1.7, 0.62), vec3(3.4, 3.2, 2.5), feu) * feu;
        gl_Position = feu > 0.01 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vQ;
      varying vec3 vC;
      void main() { gl_FragColor = vec4(vC * (1.0 - vQ.x * vQ.x) * smoothstep(0.0, 0.7, vQ.y), 1.0); }
    `,
  })
  const traitsMesh = new THREE.Mesh(g, matiere)
  traitsMesh.frustumCulled = false
  traitsMesh.renderOrder = 5

  const gHalo = new THREE.PlaneGeometry(1, 1)
  const matiereHalo = new THREE.ShaderMaterial({
    ...additif,
    depthTest: false,
    uniforms: communs,
    vertexShader: /* glsl */ `
      uniform vec4 uEclat;
      varying vec2 vQ;
      void main() {
        vQ = position.xy * 2.0;
        gl_Position = projectionMatrix * viewMatrix * vec4(uEclat.xyz + vec3(position.xy * 4.4, 0.1), 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec4 uEclat;
      varying vec2 vQ;
      void main() {
        float r = length(vQ), f = smoothstep(1.0, 0.3, r);
        vec3 c = vec3(3.2, 3.0, 2.4) * exp(-r * r * 95.0) + vec3(0.5, 0.4, 0.17) * exp(-r * r * 15.0) * f;
        gl_FragColor = vec4(c * uEclat.w, 1.0);
      }
    `,
  })
  const halo = new THREE.Mesh(gHalo, matiereHalo)
  halo.frustumCulled = false
  halo.renderOrder = 6
  const groupe = new THREE.Group()
  groupe.add(traitsMesh, halo)
  return {
    groupe,
    uAxe,
    liberer() {
      g.dispose()
      gHalo.dispose()
      matiere.dispose()
      matiereHalo.dispose()
    },
  }
}

/** La fente : le trait des deux aiguilles devient une lame de lumière qui coupe l'image. */
export function creerFente(communs: Communs) {
  const uLame = { value: new THREE.Vector4() } // bas, haut, intensité, largeur
  const g = new THREE.PlaneGeometry(1, 1)
  const matiere = new THREE.ShaderMaterial({
    ...additif,
    depthTest: false,
    uniforms: { ...communs, uLame },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      void main() {
        vP = position.xy * vec2(5.0, 14.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(vP, 0.42, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec4 uLame;
      uniform vec3 uBraiseCoeur;
      varying vec2 vP;
      void main() {
        float y = max(max(uLame.x - vP.y, vP.y - uLame.y), 0.0);
        float d = length(vec2(vP.x, y)), l = uLame.w;
        vec3 c = uBraiseCoeur * 1.5 * exp(-pow(d / l, 2.0));
        c += vec3(1.0, 0.24, 0.03) * (0.6 * exp(-d / 0.06) + 0.3 * exp(-d / 0.3));
        gl_FragColor = vec4(c * uLame.z * smoothstep(2.5, 1.4, d), 1.0);
      }
    `,
  })
  const lame = new THREE.Mesh(g, matiere)
  lame.frustumCulled = false
  lame.renderOrder = 8
  return {
    lame,
    uLame,
    liberer() {
      g.dispose()
      matiere.dispose()
    },
  }
}
