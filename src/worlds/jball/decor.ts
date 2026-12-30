import * as THREE from "three"
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { GLSL_BASE, GLSL_LUMIERE, type Uniformes } from "./lumiere"
import { BEC_COIN, BEC_MILIEU, POCHES, TABLE } from "./physique"

type P2 = readonly [number, number]
type Repere = (u: number, v: number, s: number) => [number, number, number]

const COUSSIN: P2[] = [[1.9, 0], [0.6, 0], [0.1, 1.08], [0.01, 1.18], [0, 1.27], [0.05, 1.36], [0.16, 1.41], [1.9, 1.66]]
const BOIS: P2[] = [[1.85, 0.8], [1.85, 1.7], [1.92, 1.77], [6.2, 1.8], [6.5, 1.74], [6.7, 1.58], [6.78, 1.3], [6.8, -5]]

/** Barre de profil constant ; ses deux bouts peuvent être coupés en biais. */
function barre(profil: P2[], place: Repere, s0: number, s1: number, b0 = 0, b1 = 0, bouts = false) {
  const t: number[] = []
  const pt = ([u, v]: P2, bout: 0 | 1) => place(u, v, bout ? s1 + b1 * u : s0 - b0 * u)
  for (let i = 0; i < profil.length - 1; i++) {
    const a = pt(profil[i], 0), b = pt(profil[i + 1], 0), c = pt(profil[i + 1], 1), d = pt(profil[i], 1)
    t.push(...a, ...b, ...c, ...a, ...c, ...d)
  }
  if (bouts)
    for (const k of [0, 1] as const)
      for (let i = 1; i < profil.length - 1; i++) t.push(...pt(profil[0], k), ...pt(profil[i], k), ...pt(profil[i + 1], k))
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(t, 3))
  const n = toCreasedNormals(g, 0.7)
  if (n !== g) g.dispose()
  return n
}

function fusionner(liste: THREE.BufferGeometry[]) {
  const propres = liste.map((g) => {
    const n = g.index ? g.toNonIndexed() : g
    for (const nom of Object.keys(n.attributes)) if (nom !== "position" && nom !== "normal") n.deleteAttribute(nom)
    return n
  })
  const g = mergeGeometries(propres)
  propres.forEach((p) => p.dispose())
  liste.forEach((p) => p.dispose())
  return g
}

/** Pièce d'or massive, percée de sa poche. Contour dans le plan (x, z), épaisseur vers le bas. */
function piece(contour: THREE.Shape, lisse: number) {
  const g = new THREE.ExtrudeGeometry(contour, {
    depth: 5, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.16, bevelOffset: -0.16, bevelSegments: lisse > 20 ? 5 : 2, curveSegments: lisse,
  })
  // Le plan (x, y) du contour devient (x, z) ; la face avant regarde vers le haut.
  g.rotateX(Math.PI / 2)
  g.translate(0, 1.72, 0)
  const n = toCreasedNormals(g, 0.6)
  if (n !== g) g.dispose()
  return n
}

function formeMilieu() {
  const f = new THREE.Shape()
  const c = POCHES[0].x - TABLE.x
  const r = 2.42
  const a = Math.asin(Math.min(1, Math.sqrt(r * r - (1.75 - c) ** 2) / r))
  f.moveTo(1.75, -4.4)
  f.lineTo(5.9, -4.4)
  f.quadraticCurveTo(7, -4.4, 7, -3.3)
  f.lineTo(7, 3.3)
  f.quadraticCurveTo(7, 4.4, 5.9, 4.4)
  f.lineTo(1.75, 4.4)
  f.lineTo(1.75, Math.sin(a) * r)
  f.absarc(c, 0, r, a, -a, true)
  f.closePath()
  return f
}

function formeCoin() {
  const f = new THREE.Shape()
  const c = 0.85
  const r = 2.5
  const y = c - Math.sqrt(r * r - (1.75 - c) ** 2)
  const a = Math.atan2(y - c, 1.75 - c)
  f.moveTo(1.75, -4)
  f.lineTo(7, -4)
  f.lineTo(7, 4)
  f.quadraticCurveTo(7, 7, 4, 7)
  f.lineTo(-4, 7)
  f.lineTo(-4, 1.75)
  f.lineTo(y, 1.75)
  f.absarc(c, c, r, Math.PI / 2 - a, a, true)
  f.closePath()
  return f
}

export function* creerDecor(U: Uniformes, haut: boolean) {
  const { x: X, pied, tete, milieu } = TABLE
  const coussins: THREE.BufferGeometry[] = []
  const bois: THREE.BufferGeometry[] = []
  const biaisM = -0.25
  const biaisC = 1.0
  for (const s of [1, -1]) {
    const cote: Repere = (u, v, z) => [s * (X + u), v, z]
    coussins.push(barre(COUSSIN, cote, milieu + BEC_MILIEU, pied - BEC_COIN, -biaisM, biaisC, true))
    coussins.push(barre(COUSSIN, cote, tete + BEC_COIN, milieu - BEC_MILIEU, biaisC, -biaisM, true))
    bois.push(barre(BOIS, cote, milieu + 4, pied - 3.5), barre(BOIS, cote, tete + 3.5, milieu - 4))
  }
  for (const [z0, s] of [[pied, 1], [tete, -1]] as const) {
    const cote: Repere = (u, v, x) => [x, v, z0 + s * u]
    coussins.push(barre(COUSSIN, cote, -X + BEC_COIN, X - BEC_COIN, biaisC, biaisC, true))
    bois.push(barre(BOIS, cote, -X + 3.5, X - 3.5))
  }

  yield
  const lisse = haut ? 32 : 14
  const ors: THREE.BufferGeometry[] = []
  const milieuG = piece(formeMilieu(), lisse)
  yield
  const coinG = piece(formeCoin(), lisse)
  yield
  for (const s of [1, -1]) {
    ors.push(milieuG.clone().scale(s, 1, 1).translate(s * X, 0, milieu))
    ors.push(coinG.clone().scale(s, 1, 1).translate(s * X, 0, pied))
    ors.push(coinG.clone().scale(s, 1, -1).translate(s * X, 0, tete))
  }
  milieuG.dispose()
  coinG.dispose()

  // Bord du trou : le feutre s'arrondit puis descend. Le puits, lui, est en or.
  const levres: THREE.BufferGeometry[] = []
  const puits: THREE.BufferGeometry[] = []
  for (const p of POCHES) {
    const arc = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 8) * Math.PI * 0.5
      return new THREE.Vector2(p.r + 0.4 - Math.sin(a) * 0.4, -0.4 + Math.cos(a) * 0.4)
    })
    levres.push(new THREE.LatheGeometry([...arc, new THREE.Vector2(p.r, -1.1)], haut ? 64 : 28).translate(p.x, 0, p.z))
    const fond = [[p.r + 0.02, -1.0], [p.r + 0.02, -2.6], [p.r - 0.2, -4], [p.r - 0.9, -5.6], [0, -6.4]] as const
    puits.push(new THREE.LatheGeometry(fond.map(([a, b]) => new THREE.Vector2(a, b)), haut ? 48 : 24).translate(p.x, 0, p.z))
  }
  const plan = new THREE.PlaneGeometry(X * 2 + 1.4, pied - tete + 1.4).rotateX(-Math.PI / 2).translate(0, 0, milieu)

  yield
  const gTapis = fusionner([plan, ...coussins, ...levres])
  const gBois = fusionner(bois)
  const gOr = fusionner([...ors, ...puits])

  const sommets = /* glsl */ `
    varying vec3 vP, vN, vE;
    void main() {
      vP = position;
      vN = normal;
      gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      vE = gl_Position.xyw;
    }`
  const entete = `#define CELLULE ${haut ? "512.0" : "256.0"}
${GLSL_BASE}${GLSL_LUMIERE}varying vec3 vP, vN, vE;\n`

  const mTapis = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...U },
    vertexShader: sommets,
    fragmentShader: /* glsl */ `
      ${entete}
      uniform sampler2D uGrain;
      void main() {
        vec2 p = vP.xz;
        bool plat = vP.y > -0.001 && vP.y < 0.001;
        ${POCHES.map((q) => `if (plat && distance(p, vec2(${q.x.toFixed(2)}, ${q.z.toFixed(2)})) < ${(q.r + 0.4).toFixed(2)}) discard;`).join("\n        ")}
        vec3 V = cameraPosition - vP;
        float d = length(V);
        V /= d;
        vec3 Ng = normalize(vN);
        if (dot(Ng, V) < 0.0) Ng = -Ng;
        vec2 uv = plat ? p : abs(Ng.x) > abs(Ng.z) ? vec2(vP.y + p.x, p.y) : vec2(p.x, vP.y + p.y);
        vec4 a = texture2D(uGrain, uv / 5.0);
        vec4 b = texture2D(uGrain, vec2(uv.y - uv.x * 0.6, uv.x + uv.y * 0.6) / 13.0);
        vec2 g = (a.xy - 0.5) * 1.5 + (b.xy - 0.5) * 0.8;
        // L'onde de choc couche la laine sur son passage.
        vec2 o = p - uOnde.xy;
        float ro2 = length(o) - uOnde.z;
        g += o / max(length(o), 0.1) * uOnde.w * exp(-ro2 * ro2 * 0.9) * sin(ro2 * 2.2) * 1.4;
        vec3 N = normalize(Ng + vec3(g.x, 0.0, g.y) * (plat ? 1.0 : 0.5));

        vec2 q = clamp(p, vec2(-22.15, -66.65), vec2(22.15, 22.15));
        vec2 ut = uvTapis(q);
        vec4 e = textureLod(uEclair, ut, 0.0) * mix(vec4(1.0), textureLod(uOmbre, ut, 0.0), plat ? 1.0 : 0.4);
        // Relief : chaque lampe prend la laine sous son angle, la porte la rase.
        vec3 L0 = normalize(vec3(0.0, 26.0, clamp(vP.z, 36.0, 64.0)) - vP), L1 = normalize(vec3(0.0, 26.0, clamp(vP.z, -19.0, 7.0)) - vP);
        vec3 L2 = normalize(vec3(0.0, 26.0, clamp(vP.z, -76.0, -48.0)) - vP), L3 = normalize(vec3(0.0, 5.0, -70.0) - vP);
        vec4 rel = clamp(vec4(dot(N, L0) / L0.y, dot(N, L1) / L1.y, dot(N, L2) / L2.y, 1.0 + (dot(N, L3) / (L3.y + 0.45) - 1.0) * 0.75 * exp(-d * 0.06)), 0.0, 3.0);
        float lampes = dot(e.rgb * rel.rgb, uPuissance);
        float lampesG = dot(e.rgb, uPuissance);
        float porte = e.a * rel.a * uPorte;
        float usure = 0.88 + 0.24 * texture2D(uGrain, p.yx / vec2(90.0, 31.0)).b;
        vec3 fibre = TAPIS * usure * (0.55 + 0.9 * a.b);
        vec3 col = fibre * (CHAUD * lampes + LUEUR * porte * 1.6) + LUEUR * porte * (0.13 + 0.2 * a.a);
        // Duvet : la laine s'éclaire à contre-jour et en vue rasante.
        float ras = pow(1.0 - max(dot(Ng, V), 0.0), 4.0);
        float contre = pow(max(dot(-V, L2), 0.0), 3.0);
        col += vec3(0.020, 0.14, 0.095) * lampesG * (0.25 + a.a) * ras * (0.35 + 1.1 * contre);
        col += mix(LUEUR, vec3(1.0, 0.2, 0.04), 0.35) * porte * ras * (0.35 + 0.5 * a.a) * 1.25;
        // Poussière de craie tombée sur le drap.
        col += vec3(0.10, 0.16, 0.17) * lampesG * smoothstep(0.80, 0.95, a.a * b.a * 1.4) * 0.35;
        if (distance(p, POCHE.xy) < 9.0) col += vec3(0.075, 0.095, 0.05) * lueurPoche(vP, plat ? N : Ng) * (vP.y < -0.02 ? 0.3 : 0.6);
        gl_FragColor = vec4(finir(col, d, vE), 1.0);
      }`,
  })

  const laiton = /* glsl */ `
    vec3 laiton(vec3 P, vec3 N, vec3 V, float rug) {
      vec3 R = reflect(-V, N);
      vec3 F = OR + (1.0 - OR) * pow(1.0 - max(dot(N, V), 0.0), 5.0);
      vec3 net = monde(P + N * 0.02, R, rug, -1);
      vec3 large = decor(P + N * 0.02, normalize(R + N * 0.35), 0.38);
      return F * (net * 0.72 + large * 0.5 + diffuse(P, N) * 0.16);
    }
  `
  const mBois = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...U },
    vertexShader: sommets,
    fragmentShader: /* glsl */ `
      ${entete}
      ${laiton}
      float hach(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float bruit(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hach(i), hach(i + vec2(1, 0)), f.x), mix(hach(i + vec2(0, 1)), hach(i + 1.0), f.x), f.y);
      }
      void main() {
        vec3 V = cameraPosition - vP;
        float d = length(V);
        V /= d;
        vec3 N = normalize(vN);
        if (dot(N, V) < 0.0) N = -N;
        vec2 dep = vec2(abs(vP.x) - 22.2, abs(vP.z + 22.25) - 44.45);
        bool longue = dep.x > dep.y;
        float u = longue ? dep.x : dep.y, l = longue ? vP.z + 22.2 : vP.x;
        float fin = fwidth(u) + 0.004, net = smoothstep(0.35, 0.03, fin);
        float veine = bruit(vec2(l * 0.12, u * 3.0 + bruit(vec2(l * 0.05, u)) * 3.0));
        float pore = bruit(vec2(l * 1.6, u * 34.0)) * net;
        vec3 bois = mix(vec3(0.030, 0.0085, 0.0035), vec3(0.115, 0.036, 0.013), veine) * (1.0 - 0.4 * pore);
        float ny = step(0.5, N.y);
        float filet = max(bande(u - 2.3, 0.055, fin), bande(u - 5.95, 0.035, fin)) * ny;
        vec2 m = vec2(mod(l + 5.55, 11.1) - 5.55, u - 4.1);
        float los = (abs(m.x) / 0.30 + abs(m.y) / 0.62 - 1.0) * 0.27;
        filet = max(filet, (1.0 - smoothstep(-fin * 0.6, fin * 0.6, los)) * ny);
        vec3 E = diffuse(vP, N);
        float F = 0.045 + 0.955 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
        vec3 col = bois * E * (1.0 - F) + monde(vP + N * 0.02, reflect(-V, N), 0.012 + 0.01 * veine, -1) * F * 0.85;
        if (filet > 0.01) col = mix(col, laiton(vP, N, V, 0.05), filet);
        gl_FragColor = vec4(finir(col, d, vE), 1.0);
      }`,
  })

  const mOr = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...U },
    vertexShader: sommets,
    fragmentShader: /* glsl */ `
      ${entete}
      ${laiton}
      void main() {
        vec3 V = cameraPosition - vP;
        float d = length(V);
        V /= d;
        vec3 N = normalize(vN);
        if (dot(N, V) < 0.0) N = -N;
        vec3 col = laiton(vP, N, V, 0.035);
        // Lumière qui monte du puits.
        float ici = 1.0 - smoothstep(2.6, 3.6, distance(vP.xz, POCHE.xy));
        float lueur = exp(-(vP.y + 5.0) * 0.42) * step(vP.y, 1.6);
        vec2 r = normalize(vP.xz - POCHE.xy);
        float dedans = max(0.0, -dot(N.xz, r));
        col = mix(col * smoothstep(-5.0, 0.5, vP.y), col, step(0.0, vP.y));
        col += OR * vec3(1.0, 0.68, 0.32) * lueur * (0.25 + 0.9 * dedans + (vP.y < -2.5 ? 0.6 : 0.0)) * uPoche * 0.85 * ici;
        gl_FragColor = vec4(finir(col, d, vE), 1.0);
      }`,
  })
  const groupe = new THREE.Group()
  const mailles = [new THREE.Mesh(gTapis, mTapis), new THREE.Mesh(gBois, mBois), new THREE.Mesh(gOr, mOr)]
  for (const m of mailles) m.frustumCulled = false
  groupe.add(...mailles)
  return {
    groupe,
    liberer() {
      for (const m of mailles) {
        m.geometry.dispose()
        m.material.dispose()
      }
    },
  }
}
