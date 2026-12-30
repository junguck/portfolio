import * as THREE from "three"
import { compiler, rendreDansTexture } from "../rendu"
import { CARTE, GLSL_BASE, type Uniformes } from "./lumiere"
import { NB } from "./physique"

const PLEIN = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`

/** Dessine une fois un nuanceur dans une texture, dès qu'il est prêt : la page n'attend jamais. */
export function cuire(gl: THREE.WebGLRenderer, cible: THREE.WebGLRenderTarget, fragment: string) {
  const materiau = new THREE.ShaderMaterial({ vertexShader: PLEIN, fragmentShader: fragment, depthTest: false })
  const geometrie = new THREE.PlaneGeometry(2, 2)
  const scene = new THREE.Scene()
  const maille = new THREE.Mesh(geometrie, materiau)
  maille.frustumCulled = false
  scene.add(maille)
  const camera = new THREE.Camera()
  void compiler(gl, scene, camera, cible).then(() => {
    rendreDans(gl, cible, scene, camera)
    materiau.dispose()
    geometrie.dispose()
  })
}

function rendreDans(gl: THREE.WebGLRenderer, cible: THREE.WebGLRenderTarget, s: THREE.Scene, c: THREE.Camera) {
  const avant = gl.getRenderTarget()
  gl.setRenderTarget(cible)
  gl.render(s, c)
  gl.setRenderTarget(avant)
}

/** Lumière de chaque groupe de lampes, puis de la porte, sur le tapis nu : intégrée une fois pour toutes. */
export function carteEclair() {
  const l = 52
  const h = 96
  const donnees = new Uint16Array(l * h * 4)
  const lisse = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b)
  const lampe = (x: number, z: number, centre: number) => {
    let e = 0
    // L'abat-jour coupe la lumière sur les côtés.
    const coupe = 1 - lisse(0.3, 1.35, Math.abs(x) / 26)
    for (let k = 0; k < 12; k++) {
      const dz = centre - 21 + 3.5 * (k + 0.5) - z
      const d2 = x * x + 676 + dz * dz
      e += 676 / (d2 * d2)
    }
    return ((e * 4.6 * 3.5) / Math.PI) * 0.72 * coupe
  }
  const porte = (x: number, z: number) => {
    const fuite = z + 70
    let e = 0
    for (let k = 0; k < 6; k++) {
      const y = 2 + (10 * (k + 0.5)) / 6
      const d = Math.sqrt(0.64 * x * x + y * y + fuite * fuite) + 3
      e += (0.35 + y) / (d * Math.sqrt(d))
    }
    // Elle sort de l'arche en s'évasant : une allée de lumière.
    return ((e * 1.6 * 6) / 6) * (0.1 + 0.9 * (1 - lisse(0.35, 1.25, Math.abs(x) / (5 + 0.17 * fuite))))
  }
  for (let j = 0, n = 0; j < h; j++)
    for (let i = 0; i < l; i++) {
      const x = CARTE.x + ((i + 0.5) / l) * CARTE.l
      const z = CARTE.z + ((j + 0.5) / h) * CARTE.h
      for (const v of [lampe(x, z, 50), lampe(x, z, -6), lampe(x, z, -62), porte(x, z)]) donnees[n++] = THREE.DataUtils.toHalfFloat(v)
    }
  const texture = new THREE.DataTexture(donnees, l, h, THREE.RGBAFormat, THREE.HalfFloatType)
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

const BRUIT = /* glsl */ `
float hach(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/** Bruit de valeur périodique. */
float bruit(vec2 p, vec2 n) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 a = mod(i, n), b = mod(i + 1.0, n);
  return mix(mix(hach(a), hach(vec2(b.x, a.y)), f.x), mix(hach(vec2(a.x, b.y)), hach(b), f.x), f.y);
}
`

/** La laine : trame sergée, fibres couchées dans tous les sens, bouloches. rg : pente, b : hauteur, a : duvet. */
export function carteGrain(gl: THREE.WebGLRenderer, taille: number) {
  const cible = new THREE.WebGLRenderTarget(taille, taille, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    anisotropy: Math.min(16, gl.capabilities.getMaxAnisotropy()),
  })
  cuire(
    gl,
    cible,
    /* glsl */ `
    varying vec2 vUv;
    ${BRUIT}
    float fibres(vec2 u, vec2 d, vec2 n) {
      vec2 p = vec2(dot(u, d), dot(u, vec2(-d.y, d.x)));
      return bruit(p * n, n);
    }
    float hauteur(vec2 u) {
      vec2 v = u + 0.012 * (vec2(bruit(u * 9.0, vec2(9.0)), bruit(u * 9.0 + 4.0, vec2(9.0))) - 0.5);
      float h = 0.0;
      h += 0.30 * fibres(v, vec2(1.0, 0.0), vec2(26.0, 230.0));
      h += 0.30 * fibres(v, vec2(0.0, 1.0), vec2(24.0, 240.0));
      h += 0.26 * fibres(v, vec2(1.0, 1.0), vec2(16.0, 170.0));
      h += 0.26 * fibres(v, vec2(2.0, -1.0), vec2(10.0, 110.0));
      h += 0.20 * fibres(v, vec2(-1.0, 3.0), vec2(8.0, 80.0));
      h += 0.16 * (0.5 + 0.5 * sin(6.28318 * (v.x * 84.0 + v.y * 84.0)));
      h += 0.35 * bruit(u * 38.0, vec2(38.0)) + 0.25 * bruit(u * 11.0, vec2(11.0));
      return h;
    }
    void main() {
      float e = 1.0 / ${taille.toFixed(1)};
      float h = hauteur(vUv);
      vec2 g = vec2(hauteur(vUv + vec2(e, 0.0)) - h, hauteur(vUv + vec2(0.0, e)) - h);
      float duvet = smoothstep(0.55, 0.95, fibres(vUv, vec2(1.0, 2.0), vec2(14.0, 150.0)) * 0.6 + 0.5 * bruit(vUv * 60.0, vec2(60.0)));
      gl_FragColor = vec4(clamp(g * 2.6 + 0.5, 0.0, 1.0), clamp(h * 0.55, 0.0, 1.0), duvet);
    }`,
  )
  return cible
}

/** Chiffres des billes, dans la police du site. Une cellule de 512 px par numéro. */
export async function carteChiffres(gl: THREE.WebGLRenderer, cote: number) {
  const toile = document.createElement("canvas")
  toile.width = toile.height = cote * 4
  const ctx = toile.getContext("2d", { willReadFrequently: true })!
  const police = (px: number) => `700 ${px}px "Instrument Sans Variable", "Instrument Sans", Arial, sans-serif`
  await document.fonts.load(police(200)).catch(() => [])
  ctx.fillStyle = "#000"
  ctx.fillRect(0, 0, toile.width, toile.height)
  ctx.fillStyle = "#fff"
  ctx.textAlign = "center"
  ctx.textBaseline = "alphabetic"
  for (let i = 1; i < NB; i++) {
    const x = ((i % 4) + 0.5) * cote
    const y = (Math.floor(i / 4) + 0.5) * cote
    const px = cote * (i > 9 ? 0.6 : 0.74)
    ctx.font = police(px)
    const m = ctx.measureText(String(i))
    ctx.fillText(String(i), x + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, y + m.actualBoundingBoxAscent / 2)
    if (i === 6 || i === 9) ctx.fillRect(x - cote * 0.17, y + cote * 0.32, cote * 0.34, cote * 0.045)
  }
  const texture = new THREE.CanvasTexture(toile)
  texture.format = THREE.RedFormat
  texture.colorSpace = THREE.NoColorSpace
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
  return texture
}

/**
 * Ombres exactes des billes sur le tapis, vues de dessus. Un canal par groupe de lampes, le dernier pour la porte.
 * Chaque bille multiplie la carte par la part de lampe qu'elle laisse voir.
 */
export function creerOmbres(U: Uniformes, haut: boolean) {
  const cible = new THREE.WebGLRenderTarget(haut ? 832 : 416, haut ? 1536 : 768, { depthBuffer: false })
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(1, 1, 1)
  const camera = new THREE.Camera()
  const multiplier = {
    transparent: true,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcColorFactor,
  } as const
  const geometrie = new THREE.InstancedBufferGeometry()
  geometrie.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3))
  geometrie.setIndex([0, 1, 2, 0, 2, 3])
  geometrie.setAttribute("aRang", new THREE.InstancedBufferAttribute(Float32Array.from({ length: NB }, (_, i) => i), 1))
  geometrie.instanceCount = NB
  const placer = /* glsl */ `gl_Position = vec4((p - vec2(${CARTE.x}.0, ${CARTE.z}.0)) / vec2(${CARTE.l}.0, ${CARTE.h}.0) * 2.0 - 1.0, 0.0, 1.0);`

  const lampes = new THREE.ShaderMaterial({
    ...multiplier,
    uniforms: { ...U },
    vertexShader: /* glsl */ `
      ${GLSL_BASE}
      attribute float aRang;
      varying vec2 vP;
      varying vec3 vC;
      void main() {
        vec4 b = uBille[int(aRang + 0.5)];
        vC = b.xyz;
        float e = b.w > 0.5 && b.y > 0.3 ? 6.0 : 0.0;
        vec2 p = b.xz + vec2(position.x, position.y * 2.0 - 1.0) * e;
        vP = p;
        ${placer}
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vP;
      varying vec3 vC;
      float visible(float zc) {
        vec3 P = vec3(vP.x, 0.0, vP.y), c = vC - P;
        float v = 0.0;
        for (int k = 0; k < 10; k++) {
          vec3 X = vec3(0.0, 26.0, zc - 18.9 + 4.2 * float(k)) - P;
          float d = length(X);
          vec3 L = X / d;
          float b = dot(c, L);
          float dp = sqrt(max(dot(c, c) - b * b, 0.0));
          float f = 0.02 + 3.0 * max(b, 0.0) / d;
          v += b < 0.0 ? 1.0 : smoothstep(1.0 - f, 1.0 + f, dp);
        }
        return v / 10.0;
      }
      void main() {
        float bord = smoothstep(6.0, 4.6, max(abs(vP.x - vC.x), abs(vP.y - vC.z)));
        vec3 v = vec3(visible(50.0), visible(-6.0), visible(-62.0));
        float r = length(vP - vC.xz);
        v *= mix(1.0, 0.45, exp(-r * r * 0.9));
        gl_FragColor = vec4(mix(vec3(1.0), v, bord), 1.0);
      }`,
  })
  const porte = new THREE.ShaderMaterial({
    ...multiplier,
    uniforms: { ...U },
    vertexShader: /* glsl */ `
      ${GLSL_BASE}
      attribute float aRang;
      varying vec2 vP;
      varying vec3 vC;
      void main() {
        vec4 b = uBille[int(aRang + 0.5)];
        vC = b.xyz;
        vec2 d = normalize(b.xz - vec2(0.0, -70.0));
        float l = b.w > 0.5 && b.y > 0.3 ? 1.0 : 0.0;
        vec2 p = b.xz + (d * (position.y * 48.0 - 1.4) + vec2(-d.y, d.x) * position.x * (1.6 + position.y * 7.0)) * l;
        vP = p;
        ${placer}
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vP;
      varying vec3 vC;
      void main() {
        vec3 P = vec3(vP.x, 0.0, vP.y), c = vC - P;
        float v = 0.0;
        for (int k = 0; k < 7; k++) {
          vec3 X = vec3(0.0, 1.2 + 1.7 * float(k), -70.0) - P;
          float d = length(X);
          vec3 L = X / d;
          float b = dot(c, L);
          float dp = sqrt(max(dot(c, c) - b * b, 0.0));
          float f = 0.03 + 4.0 * max(b, 0.0) / d;
          v += b < 0.0 ? 1.0 : smoothstep(1.0 - f, 1.0 + f, dp);
        }
        float loin = smoothstep(46.0, 20.0, length(vP - vC.xz));
        gl_FragColor = vec4(1.0, 1.0, 1.0, mix(1.0, v / 7.0 * 0.96 + 0.04, loin));
      }`,
  })
  const a = new THREE.Mesh(geometrie, lampes)
  const b = new THREE.Mesh(geometrie, porte)
  a.frustumCulled = b.frustumCulled = false
  scene.add(a, b)
  return {
    texture: cible.texture,
    cible,
    rendre(gl: THREE.WebGLRenderer) {
      b.visible = U.uPorte.value > 0.001
      rendreDansTexture(gl, scene, camera, cible)
    },
    liberer() {
      cible.dispose()
      geometrie.dispose()
      lampes.dispose()
      porte.dispose()
    },
  }
}
