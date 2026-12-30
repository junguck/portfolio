import * as THREE from "three"
import { ECRAN } from "./plan"
import type { Uniformes } from "./uniformes"

/** Dessus de la table, sous le téléphone. */
export const TABLE = -2.35

const STUDIO = /* glsl */ `
  uniform float uBord, uTemps;
  uniform vec4 uZones[5];
  uniform vec3 uTeintes[5];
  uniform float uForces[5];
  /** Lumière de studio autour du téléphone : une grande boîte froide au fond, un liseré rose à droite. */
  vec3 studio(vec3 r, float flou) {
    float az = atan(r.z, r.x);
    float e = r.y;
    float a = exp(-pow((e - .30) / (.13 + flou * .32), 2.));
    vec3 c = vec3(.006, .007, .011);
    c += vec3(.72, .86, 1.05) * a * pow(.5 + .5 * cos(az + 2.1), 4.) * 2.6;
    c += vec3(1., .36, .58) * a * pow(.5 + .5 * cos(az - .25), 5.) * 2.2;
    c += vec3(.62, .74, 1.) * a * pow(.5 + .5 * cos(az - 1.9), 6.) * .9;
    c += vec3(.55, .62, .80) * .20 * smoothstep(.55 - flou * .3, .98, e) * (.35 + .65 * smoothstep(-.4, .7, -r.z));
    return c;
  }
  float cadre(vec2 p, float d) {
    vec2 q = abs(p) - vec2(10. + d, 21.65 + d) + 3.1 + d;
    return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - 3.1 - d;
  }
`

type Point = [debord: number, y: number]

/** Fait tourner un profil autour du rectangle arrondi de l'écran. */
function ceinture(profil: Point[], coins: number) {
  const position: number[] = []
  const normal: number[] = []
  const index: number[] = []
  const tour: [number, number, number, number][] = []
  ;([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).forEach(([sx, sz], i) => {
    for (let k = 0; k <= coins; k++) {
      const a = (i + k / coins) * (Math.PI / 2)
      tour.push([sx, sz, Math.cos(a), Math.sin(a)])
    }
  })
  const n = tour.length
  profil.forEach(([d, y], j) => {
    const [d0, y0] = profil[Math.max(0, j - 1)]
    const [d1, y1] = profil[Math.min(profil.length - 1, j + 1)]
    const l = Math.hypot(d1 - d0, y1 - y0) || 1
    const nx = -(y1 - y0) / l
    const ny = (d1 - d0) / l
    for (const [sx, sz, dx, dz] of tour) {
      position.push(sx * (ECRAN.l - ECRAN.r) + dx * (ECRAN.r + d), y, sz * (ECRAN.p - ECRAN.r) + dz * (ECRAN.r + d))
      normal.push(dx * nx, ny, dz * nx)
    }
    if (j === profil.length - 1) return
    for (let i = 0; i < n; i++) {
      const a = j * n + i
      const b = j * n + ((i + 1) % n)
      index.push(a, b, a + n, a + n, b, b + n)
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3))
  g.setIndex(index)
  return g
}

const SOMMETS = /* glsl */ `
  uniform float uReflet;
  varying vec3 vP, vN;
  void main() {
    vP = position;
    vN = normal;
    vec3 p = position;
    p.y = mix(p.y, 2. * ${TABLE.toFixed(2)} - p.y, uReflet);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }
`

/** Le téléphone posé dans le noir : verre bombé, tranche métallique, table laquée. */
export function creerTelephone(U: Uniformes, coins: number) {
  const libere: { dispose: () => void }[] = []
  const garder = <O extends { dispose: () => void }>(o: O) => {
    libere.push(o)
    return o
  }
  const groupe = new THREE.Group()

  const metal = garder(
    ceinture(
      [[0.82, -0.12], [0.86, -0.1], [0.94, -0.12], [1.02, -0.2], [1.06, -0.32], [1.07, -0.5], [1.07, -1.85], [1.06, -2.02], [1.02, -2.16], [0.94, -2.26], [0.8, -2.32], [0.3, -2.34]],
      coins,
    ),
  )
  const corps = (reflet: number) =>
    garder(
      new THREE.ShaderMaterial({
        uniforms: { ...U, uReflet: { value: reflet } },
        side: reflet ? THREE.BackSide : THREE.FrontSide,
        vertexShader: SOMMETS,
        fragmentShader: /* glsl */ `
          ${STUDIO}
          uniform float uReflet;
          varying vec3 vP, vN;
          float boite(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
          void main() {
            vec3 N = normalize(vN);
            vec3 oeil = cameraPosition;
            if (uReflet > .5) oeil.y = 2. * ${TABLE.toFixed(2)} - oeil.y;
            vec3 V = normalize(oeil - vP);
            vec3 r = reflect(-V, N);
            float f = pow(1. - max(dot(N, V), 0.), 5.);
            vec3 base = vec3(.34, .355, .385);
            vec3 c = studio(r, .35) * mix(base, vec3(1.), f);
            // la tranche reçoit la lumière de la table et de l'écran
            c += base * .13 * smoothstep(-2.5, -.2, vP.y) * vec3(.72, .84, 1.);
            for (int i = 0; i < 5; i++) {
              vec3 L = uZones[i].xyz - vP;
              c += base * uTeintes[i] * uForces[i] * .5 * max(N.y, 0.) / (1. + dot(L, L) * .06);
            }
            // lignes d'antenne
            float ant = min(abs(abs(vP.x) - 6.4), abs(abs(vP.z) - 17.8));
            float plat = step(max(abs(N.x), abs(N.z)), 1.) * step(.97, max(abs(N.x), abs(N.z)));
            c *= 1. - .55 * plat * (1. - smoothstep(.10, .14, ant));
            // connecteur et haut-parleurs, sur la tranche du bas
            if (vP.z > 21. && N.z > .9) {
              vec2 q = vec2(vP.x, vP.y + 1.18);
              float w = fwidth(q.x) * 1.2;
              float trou = 1. - smoothstep(-w, w, boite(q, vec2(1.32, .36), .36));
              for (int i = 0; i < 6; i++) {
                float x = 2.75 + float(i) * .62;
                trou = max(trou, 1. - smoothstep(-w, w, length(vec2(abs(q.x) - x, q.y)) - .19));
              }
              c = mix(c, vec3(.0015), trou);
              c += vec3(.10, .11, .13) * (1. - smoothstep(w, w * 3., abs(boite(q, vec2(1.32, .36), .36)))) * step(q.y, .1);
            }
            c *= mix(1., .20, uReflet) * uBord;
            gl_FragColor = vec4(c, 1.);
          }
        `,
      }),
    )
  const avant = new THREE.Mesh(metal, corps(0))
  avant.renderOrder = -1
  const reflet = new THREE.Mesh(metal, corps(1))
  reflet.renderOrder = -4

  // bordure de verre noir, légèrement bombée
  const bordure = new THREE.Mesh(
    garder(ceinture([[0, 0], [0.42, 0], [0.56, -0.006], [0.68, -0.028], [0.77, -0.07], [0.82, -0.12]], coins)),
    garder(
      new THREE.ShaderMaterial({
        uniforms: { ...U, uReflet: { value: 0 } },
        transparent: true,
        premultipliedAlpha: true,
        depthWrite: true,
        vertexShader: SOMMETS,
        fragmentShader: /* glsl */ `
          ${STUDIO}
          varying vec3 vP, vN;
          void main() {
            vec3 N = normalize(vN);
            vec3 V = normalize(cameraPosition - vP);
            float f = pow(1. - max(dot(N, V), 0.), 5.);
            vec3 c = vec3(.0014, .0015, .0021) + studio(reflect(-V, N), 0.) * (.05 + .95 * f);
            // la lumière de l'écran mange un peu le bord
            c += vec3(.010, .011, .016) * exp(-max(cadre(vP.xz, 0.), 0.) * 9.);
            float a = 1. - (.05 + .7 * f) * uBord;
            gl_FragColor = vec4(c * uBord, a);
          }
        `,
      }),
    ),
  )
  bordure.renderOrder = 2

  // la table : laque noire, halo de l'écran, reflet de la tranche
  const table = new THREE.Mesh(
    garder(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2)),
    garder(
      new THREE.ShaderMaterial({
        uniforms: { ...U },
        transparent: true,
        premultipliedAlpha: true,
        depthWrite: true,
        vertexShader: /* glsl */ `
          varying vec3 vP;
          void main() { vP = vec3(position.x, ${TABLE.toFixed(2)}, position.z); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }
        `,
        fragmentShader: /* glsl */ `
          ${STUDIO}
          varying vec3 vP;
          float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
          void main() {
            float d = cadre(vP.xz, 1.07);
            if (d < -.35) discard;
            d = max(d, 0.);
            vec3 V = normalize(cameraPosition - vP);
            // l'écran éclaire la table tout autour, avec la couleur des zones voisines
            vec3 c = vec3(.0021, .0021, .0030);
            vec3 lum = vec3(.10, .095, .13);
            for (int i = 0; i < 5; i++) {
              vec2 v = vP.xz - uZones[i].xz;
              lum += uTeintes[i] * uForces[i] * 14. / (30. + dot(v, v));
            }
            float occ = 1. - .75 * exp(-d * 1.9);
            c += lum * (.13 * exp(-d * .15) + .10 * exp(-d * .6)) * occ;
            c += studio(reflect(-V, vec3(0., 1., 0.)), .2) * .018;
            c += (h21(gl_FragCoord.xy + fract(uTemps) * 31.) - .5) * .0010;
            float f = pow(1. - max(V.y, 0.), 3.);
            float a = 1. - (.22 + .5 * f) * exp(-d * .5);
            gl_FragColor = vec4(c, a) * uBord;
          }
        `,
      }),
    ),
  )
  table.renderOrder = -3

  groupe.add(avant, reflet, bordure, table)
  return { groupe, dispose: () => libere.forEach((o) => o.dispose()) }
}
