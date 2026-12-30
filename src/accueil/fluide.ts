import * as THREE from "three"

const SOMMET = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`

const passe = (corps: string, uniforms: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({
    uniforms: { source: { value: null }, texel: { value: new THREE.Vector2() }, ...uniforms },
    vertexShader: SOMMET,
    fragmentShader: `precision highp float; varying vec2 vUv; uniform sampler2D source; uniform vec2 texel; ${corps}`,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
  })

class Double {
  lire: THREE.WebGLRenderTarget
  ecrire: THREE.WebGLRenderTarget
  constructor(l: number, h: number) {
    const options = {
      type: THREE.HalfFloatType,
      depthBuffer: false,
      magFilter: THREE.LinearFilter,
      minFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
    } as const
    this.lire = new THREE.WebGLRenderTarget(l, h, options)
    this.ecrire = new THREE.WebGLRenderTarget(l, h, options)
  }
  echanger() {
    const t = this.lire
    this.lire = this.ecrire
    this.ecrire = t
  }
  liberer() {
    this.lire.dispose()
    this.ecrire.dispose()
  }
}

/** Petite simulation de fluide : le pointeur y verse une encre qui sert de masque. */
export class Fluide {
  private gl: THREE.WebGLRenderer
  private vitesse: Double
  private encre: Double
  private pression: Double
  private divergence: Double
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private scene = new THREE.Scene()
  private ecran: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  private passes: Record<"goutte" | "advection" | "divergence" | "pression" | "gradient", THREE.ShaderMaterial>
  private aspect: number

  constructor(gl: THREE.WebGLRenderer, aspect: number, taille = 96) {
    this.gl = gl
    this.aspect = aspect
    const l = Math.round(taille * Math.min(1, aspect))
    const h = Math.round(taille / Math.max(1, aspect))
    this.vitesse = new Double(l, h)
    this.pression = new Double(l, h)
    this.divergence = new Double(l, h)
    this.encre = new Double(l * 3, h * 3)
    this.passes = {
      goutte: passe(
        `uniform vec2 a, b; uniform vec3 force; uniform float rayon, aspect;
         void main() {
           vec2 r = vec2(aspect, 1.0); vec2 p = vUv * r, u = a * r, v = b * r;
           vec2 s = v - u; float t = clamp(dot(p - u, s) / max(dot(s, s), 1e-6), 0.0, 1.0);
           float d = length(p - (u + s * t));
           gl_FragColor = vec4(texture2D(source, vUv).xyz + exp(-d * d / rayon) * force, 1.0);
         }`,
        {
          a: { value: new THREE.Vector2() },
          b: { value: new THREE.Vector2() },
          force: { value: new THREE.Vector3() },
          rayon: { value: 0.004 },
          aspect: { value: aspect },
        },
      ),
      advection: passe(
        `uniform sampler2D vitesse; uniform float dt, perte, plafond;
         void main() {
           vec2 p = vUv - dt * texture2D(vitesse, vUv).xy;
           gl_FragColor = vec4(min(texture2D(source, p).xyz * perte, vec3(plafond)), 1.0);
         }`,
        { vitesse: { value: null }, dt: { value: 0.016 }, perte: { value: 0.98 }, plafond: { value: 1000 } },
      ),
      divergence: passe(
        `void main() {
           float g = texture2D(source, vUv - vec2(texel.x, 0.0)).x, d = texture2D(source, vUv + vec2(texel.x, 0.0)).x;
           float b = texture2D(source, vUv - vec2(0.0, texel.y)).y, h = texture2D(source, vUv + vec2(0.0, texel.y)).y;
           gl_FragColor = vec4(0.5 * (d - g + h - b), 0.0, 0.0, 1.0);
         }`,
        {},
      ),
      pression: passe(
        `uniform sampler2D div;
         void main() {
           float g = texture2D(source, vUv - vec2(texel.x, 0.0)).x, d = texture2D(source, vUv + vec2(texel.x, 0.0)).x;
           float b = texture2D(source, vUv - vec2(0.0, texel.y)).x, h = texture2D(source, vUv + vec2(0.0, texel.y)).x;
           gl_FragColor = vec4((g + d + b + h - texture2D(div, vUv).x) * 0.25, 0.0, 0.0, 1.0);
         }`,
        { div: { value: null } },
      ),
      gradient: passe(
        `uniform sampler2D pression;
         void main() {
           float g = texture2D(pression, vUv - vec2(texel.x, 0.0)).x, d = texture2D(pression, vUv + vec2(texel.x, 0.0)).x;
           float b = texture2D(pression, vUv - vec2(0.0, texel.y)).x, h = texture2D(pression, vUv + vec2(0.0, texel.y)).x;
           gl_FragColor = vec4(texture2D(source, vUv).xy - vec2(d - g, h - b) * 0.5, 0.0, 1.0);
         }`,
        { pression: { value: null } },
      ),
    }
    this.ecran = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.passes.goutte)
    this.ecran.frustumCulled = false
    this.scene.add(this.ecran)
  }

  /** Le masque : rouge = encre versée. */
  get texture() {
    return this.encre.lire.texture
  }

  private dessiner(materiau: THREE.ShaderMaterial, source: THREE.WebGLRenderTarget, cible: THREE.WebGLRenderTarget) {
    materiau.uniforms.source.value = source.texture
    materiau.uniforms.texel.value.set(1 / source.width, 1 / source.height)
    this.ecran.material = materiau
    this.gl.setRenderTarget(cible)
    this.gl.render(this.scene, this.camera)
  }

  /** Trace un trait d'encre de a vers b (coordonnées 0 → 1). */
  verser(a: THREE.Vector2, b: THREE.Vector2, quantite: number, elan = 6) {
    const cible = this.gl.getRenderTarget()
    const u = this.passes.goutte.uniforms
    u.a.value.copy(a)
    u.b.value.copy(b)
    u.rayon.value = 0.006
    u.force.value.set((b.x - a.x) * elan * this.aspect, (b.y - a.y) * elan, 0)
    this.dessiner(this.passes.goutte, this.vitesse.lire, this.vitesse.ecrire)
    this.vitesse.echanger()
    u.rayon.value = 0.0125
    u.force.value.set(quantite, 0, 0)
    this.dessiner(this.passes.goutte, this.encre.lire, this.encre.ecrire)
    this.encre.echanger()
    this.gl.setRenderTarget(cible)
  }

  avancer(dt: number) {
    const cible = this.gl.getRenderTarget()
    const p = this.passes
    p.advection.uniforms.dt.value = dt
    p.advection.uniforms.vitesse.value = this.vitesse.lire.texture
    p.advection.uniforms.perte.value = Math.exp(-dt * 1.4)
    p.advection.uniforms.plafond.value = 1000
    this.dessiner(p.advection, this.vitesse.lire, this.vitesse.ecrire)
    this.vitesse.echanger()
    this.dessiner(p.divergence, this.vitesse.lire, this.divergence.ecrire)
    this.divergence.echanger()
    p.pression.uniforms.div.value = this.divergence.lire.texture
    for (let i = 0; i < 10; i++) {
      this.dessiner(p.pression, this.pression.lire, this.pression.ecrire)
      this.pression.echanger()
    }
    p.gradient.uniforms.pression.value = this.pression.lire.texture
    this.dessiner(p.gradient, this.vitesse.lire, this.vitesse.ecrire)
    this.vitesse.echanger()
    p.advection.uniforms.vitesse.value = this.vitesse.lire.texture
    p.advection.uniforms.perte.value = Math.exp(-dt * 0.42)
    p.advection.uniforms.plafond.value = 1.15
    this.dessiner(p.advection, this.encre.lire, this.encre.ecrire)
    this.encre.echanger()
    this.gl.setRenderTarget(cible)
  }

  liberer() {
    for (const d of [this.vitesse, this.encre, this.pression, this.divergence]) d.liberer()
    Object.values(this.passes).forEach((m) => m.dispose())
    this.ecran.geometry.dispose()
  }
}
