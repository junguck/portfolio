import * as THREE from "three"

/** Uniformes communs à toutes les portes : l'image du monde suivant, la taille de l'écran, le temps. */
export const partage = {
  suivante: { value: null as THREE.Texture | null },
  resolution: { value: new THREE.Vector2(1, 1) },
  temps: { value: 0 },
  /** 0 : le monde suivant charge encore, on ne voit que la lumière */
  pret: { value: 0 },
}

/** Lumière de l'ouverture : orange de Shun, qui se dissipe et laisse voir le monde suivant. */
export function creerPortail() {
  return new THREE.ShaderMaterial({
    uniforms: { ...partage, voir: { value: 0 }, force: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D suivante; uniform vec2 resolution; uniform float voir, force, temps, pret;
      varying vec2 vUv;
      void main() {
        vec2 ecran = gl_FragCoord.xy / resolution;
        float c = length((vUv - vec2(0.5, 0.66)) * vec2(1.0, 1.25));
        vec3 l = mix(vec3(1.0, 0.36, 0.09) * 1.9, vec3(0.95, 0.06, 0.004), smoothstep(0.05, 0.6, c));
        l *= force * (0.95 + 0.05 * sin(temps * 1.1 + vUv.y * 4.0));
        float bord = length((ecran - 0.5) * vec2(resolution.x / resolution.y, 1.0));
        float k = smoothstep(0.0, 0.4, voir * 1.5 - bord) * pret;
        gl_FragColor = vec4(mix(l, texture2D(suivante, ecran).rgb, k), 1.0);
      }
    `,
  })
}

/** Halo additif, pour faire déborder la lumière sans post-traitement. */
export function creerHalo(couleur = new THREE.Color(1, 0.083, 0.007)) {
  return new THREE.ShaderMaterial({
    uniforms: { force: { value: 0 }, couleur: { value: couleur } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float force; uniform vec3 couleur; varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        gl_FragColor = vec4(couleur * pow(max(0.0, 1.0 - d), 2.4) * force, 1.0);
      }
    `,
  })
}

/** Studio photo : de grandes boîtes à lumière qui se reflètent dans la laque. */
export function creerStudio(gl: THREE.WebGLRenderer) {
  const scene = new THREE.Scene()
  const geometrie = new THREE.PlaneGeometry(1, 1)
  const boite = (x: number, y: number, z: number, l: number, h: number, couleur: string, force: number) => {
    const m = new THREE.Mesh(
      geometrie,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(couleur).multiplyScalar(force), side: THREE.DoubleSide }),
    )
    m.position.set(x, y, z)
    m.scale.set(l, h, 1)
    m.lookAt(0, 0, 0)
    scene.add(m)
  }
  scene.background = new THREE.Color("#16161a")
  boite(-6, 5, 5, 4, 7, "#ffffff", 9)
  boite(7, 2, 4, 1.4, 9, "#ffffff", 6)
  boite(0, 9, 0, 9, 3, "#ffffff", 3)
  boite(3, -6, 4, 8, 2, "#ff5114", 3)
  const pmrem = new THREE.PMREMGenerator(gl)
  const cible = pmrem.fromScene(scene, 0.02)
  pmrem.dispose()
  geometrie.dispose()
  return cible
}
