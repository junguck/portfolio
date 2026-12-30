import * as THREE from "three"

const PLEIN = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`

/** Réduction à 13 prises, adoucie au premier étage pour éviter les scintillements. */
const REDUIRE = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uImage;
  uniform vec2 uPas;
  uniform float uPremier;
  vec3 lire(vec2 d) { return min(texture2D(uImage, vUv + d * uPas).rgb, vec3(24.0)); }
  vec3 bloc(vec3 a, vec3 b, vec3 c, vec3 d) {
    vec3 m = (a + b + c + d) * 0.25;
    return m / mix(1.0, 1.0 + max(m.r, max(m.g, m.b)), uPremier);
  }
  void main() {
    vec3 a = lire(vec2(-2.0, 2.0)), b = lire(vec2(0.0, 2.0)), c = lire(vec2(2.0, 2.0));
    vec3 d = lire(vec2(-2.0, 0.0)), e = lire(vec2(0.0)), f = lire(vec2(2.0, 0.0));
    vec3 g = lire(vec2(-2.0, -2.0)), h = lire(vec2(0.0, -2.0)), i = lire(vec2(2.0, -2.0));
    vec3 j = lire(vec2(-1.0, 1.0)), k = lire(vec2(1.0, 1.0)), l = lire(vec2(-1.0, -1.0)), m = lire(vec2(1.0, -1.0));
    vec3 s = bloc(j, k, l, m) * 0.5 + (bloc(a, b, d, e) + bloc(b, c, e, f) + bloc(d, e, g, h) + bloc(e, f, h, i)) * 0.125;
    gl_FragColor = vec4(s, 1.0);
  }
`

const AGRANDIR = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uImage;
  uniform vec2 uPas;
  uniform float uPoids;
  void main() {
    vec3 s = texture2D(uImage, vUv).rgb * 4.0;
    s += (texture2D(uImage, vUv + vec2(uPas.x, 0.0)).rgb + texture2D(uImage, vUv - vec2(uPas.x, 0.0)).rgb
       + texture2D(uImage, vUv + vec2(0.0, uPas.y)).rgb + texture2D(uImage, vUv - vec2(0.0, uPas.y)).rgb) * 2.0;
    s += texture2D(uImage, vUv + uPas).rgb + texture2D(uImage, vUv - uPas).rgb
       + texture2D(uImage, vUv + vec2(uPas.x, -uPas.y)).rgb + texture2D(uImage, vUv + vec2(-uPas.x, uPas.y)).rgb;
    gl_FragColor = vec4(s / 16.0, uPoids);
  }
`

const FINIR = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uImage;
  uniform sampler2D uHalo;
  uniform float uForce;
  uniform float uTemps;
  uniform float uNoir;
  float hacher(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  /* Les couleurs de la charte restent exactes ; au-delà du blanc, l'orange jaunit comme sur les affiches. */
  vec3 epaule(vec3 c) {
    const float k = 0.018;
    return c - k * log(1.0 + exp(min((c - 1.0) / k, 60.0)));
  }
  void main() {
    vec3 c = texture2D(uImage, vUv).rgb;
    c = mix(c, texture2D(uHalo, vUv).rgb, uForce);
    c = epaule(max(c, 0.0)) * uNoir;
    c = mix(c * 12.92, 1.055 * pow(max(c, 1e-6), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    // Grain de papier : casse les bandes des dégradés sombres
    vec2 g = gl_FragCoord.xy + fract(uTemps * 7.3) * 311.0;
    float n = hacher(g) + hacher(g + 71.7) - 1.0;
    c += n * mix(2.0, 1.1, smoothstep(0.0, 0.4, dot(c, vec3(0.3333)))) / 255.0;
    gl_FragColor = vec4(c, 1.0);
  }
`

/** Halo lumineux et tirage final. Le halo mélange l'image à ses versions floues : un aplat reste exact. */
export function creerTirage(etages: number) {
  const geometrie = new THREE.BufferGeometry()
  geometrie.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  geometrie.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const quad = new THREE.Mesh(geometrie)
  quad.frustumCulled = false
  scene.add(quad)

  const base = { vertexShader: PLEIN, depthTest: false, depthWrite: false }
  const reduire = new THREE.ShaderMaterial({
    ...base,
    fragmentShader: REDUIRE,
    uniforms: { uImage: { value: null as THREE.Texture | null }, uPas: { value: new THREE.Vector2() }, uPremier: { value: 0 } },
  })
  const agrandir = new THREE.ShaderMaterial({
    ...base,
    fragmentShader: AGRANDIR,
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uImage: { value: null as THREE.Texture | null }, uPas: { value: new THREE.Vector2() }, uPoids: { value: 0.6 } },
  })
  const finir = new THREE.ShaderMaterial({
    ...base,
    fragmentShader: FINIR,
    uniforms: {
      uImage: { value: null as THREE.Texture | null },
      uHalo: { value: null as THREE.Texture | null },
      uForce: { value: 0.1 },
      uTemps: { value: 0 },
      uNoir: { value: 1 },
    },
  })

  const niveaux = Array.from(
    { length: etages },
    () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter }),
  )

  const passe = (rendu: THREE.WebGLRenderer, materiau: THREE.ShaderMaterial, cible: THREE.WebGLRenderTarget | null) => {
    quad.material = materiau
    rendu.setRenderTarget(cible)
    rendu.render(scene, camera)
  }

  return {
    finir,
    tailler(l: number, h: number) {
      niveaux.forEach((c, i) => c.setSize(Math.max(2, l >> (i + 1)), Math.max(2, h >> (i + 1))))
    },
    tirer(rendu: THREE.WebGLRenderer, image: THREE.WebGLRenderTarget, force: number, temps: number, noir: number) {
      let source: THREE.WebGLRenderTarget = image
      niveaux.forEach((c, i) => {
        reduire.uniforms.uImage.value = source.texture
        ;(reduire.uniforms.uPas.value as THREE.Vector2).set(1 / source.width, 1 / source.height)
        reduire.uniforms.uPremier.value = i === 0 ? 1 : 0
        passe(rendu, reduire, c)
        source = c
      })
      for (let i = niveaux.length - 1; i > 0; i--) {
        agrandir.uniforms.uImage.value = niveaux[i].texture
        ;(agrandir.uniforms.uPas.value as THREE.Vector2).set(1 / niveaux[i].width, 1 / niveaux[i].height)
        agrandir.uniforms.uPoids.value = 0.62
        passe(rendu, agrandir, niveaux[i - 1])
      }
      finir.uniforms.uImage.value = image.texture
      finir.uniforms.uHalo.value = niveaux[0].texture
      finir.uniforms.uForce.value = force
      finir.uniforms.uTemps.value = temps
      finir.uniforms.uNoir.value = noir
      passe(rendu, finir, null)
    },
    liberer() {
      geometrie.dispose()
      for (const m of [reduire, agrandir, finir]) m.dispose()
      for (const c of niveaux) c.dispose()
    },
  }
}
