import { useEffect, useMemo, useRef } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import * as THREE from "three"
import { mediaUrl } from "../data/media"
import type { Ref } from "../worlds/types"
import { Fluide } from "./fluide"

const ASPECT = 944 / 1108
const AU_DOIGT = window.matchMedia("(hover: none)").matches

const BRUIT = /* glsl */ `
  float hache(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float bruit(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hache(i), hache(i + vec2(1, 0)), f.x), mix(hache(i + vec2(0, 1)), hache(i + vec2(1, 1)), f.x), f.y);
  }
  float seuilDe(vec2 uv) {
    float n = bruit(uv * 6.0) * 0.5 + bruit(uv * 17.0) * 0.3 + bruit(uv * 47.0) * 0.2;
    return clamp(n * 0.55 + uv.y * 0.45, 0.0, 1.0);
  }
`

type Props = {
  hauteur: number
  /** 0 : la photo ; 1 : partie en lumière */
  depart: Ref<number>
  /** 0 → 1 pendant l'entrée */
  arrivee: Ref<number>
  pointer: Ref<THREE.Vector2>
  tier: "high" | "low"
}

/** Une silhouette blanche dans l'embrasure. Le pointeur, ou le doigt, y révèle Bryan. */
export default function Portrait({ hauteur, depart, arrivee, pointer, tier }: Props) {
  const gl = useThree((s) => s.gl)
  const carte = useRef<THREE.Mesh>(null)
  const largeur = hauteur * ASPECT

  const { materiau, poussiere, silhouette, photo } = useMemo(() => {
    const charger = (id: string) => {
      const t = new THREE.TextureLoader().load(mediaUrl(id, tier === "high" ? 944 : 480))
      t.colorSpace = THREE.SRGBColorSpace
      t.premultiplyAlpha = true
      t.anisotropy = 4
      return t
    }
    const silhouette = charger("portrait-silhouette")
    const photo = charger("portrait-gilet")
    const communs = {
      silhouette: { value: silhouette },
      photo: { value: photo },
      masque: { value: null as THREE.Texture | null },
      depart: { value: 0 },
      temps: { value: 0 },
      nuit: { value: 0 },
    }
    const materiau = new THREE.ShaderMaterial({
      uniforms: communs,
      transparent: true,
      premultipliedAlpha: true,
      vertexShader: /* glsl */ `
        varying vec2 vUv; varying float vX;
        void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vX = w.x; gl_Position = projectionMatrix * viewMatrix * w; }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D silhouette, photo, masque; uniform float depart, temps, nuit; varying vec2 vUv; varying float vX;
        ${BRUIT}
        const vec3 LUEUR = vec3(1.0, 0.082, 0.007);
        void main() {
          // Il se tient dans l'embrasure : rien ne dépasse derrière les montants
          if (abs(vX) > 0.9) discard;
          float s0 = texture2D(silhouette, vUv).a;
          // La silhouette : du papier blanc, que la porte éclaire à contre-jour sur le contour
          float voisin = min(min(texture2D(silhouette, vUv + vec2(0.014, 0.004)).a, texture2D(silhouette, vUv - vec2(0.014, -0.004)).a), texture2D(silhouette, vUv + vec2(0.0, 0.012)).a);
          float bord = s0 * (1.0 - voisin) * smoothstep(0.16, 0.5, vUv.y);
          vec3 blanc = mix(vec3(1.06), vec3(1.0, 0.9, 0.84), nuit) * (0.9 + 0.1 * vUv.y);
          vec4 p = vec4(blanc * s0 + LUEUR * bord * mix(0.25, 0.6, nuit), s0);

          // Là où le pointeur est passé, la photo apparaît
          vec4 vraie = texture2D(photo, vUv);
          vraie.rgb *= mix(1.02, 0.86, nuit);
          float m = texture2D(masque, vUv).r + (bruit(vUv * 26.0 + temps * 0.2) - 0.5) * 0.05;
          float k = smoothstep(0.30, 0.335, m), lisere = smoothstep(0.24, 0.31, m) * (1.0 - smoothstep(0.34, 0.46, m));
          p = mix(p, vraie, k);
          vec3 c = p.rgb + LUEUR * lisere * 2.2 * max(s0, vraie.a * k);

          // Départ : la photo se consume de bas en haut
          float s = seuilDe(vUv), avance = depart * 1.18 - 0.06;
          float reste = smoothstep(avance, avance + 0.015, s);
          float braise = (1.0 - smoothstep(avance, avance + 0.075, s)) * reste * step(0.001, depart);
          c += LUEUR * braise * 4.5 * p.a;
          gl_FragColor = vec4(c * reste, p.a * reste);
        }
      `,
    })

    // Grains de lumière qui quittent la photo quand elle se consume
    const n = tier === "high" ? 15000 : 4500
    const reperes = new Float32Array(n * 3)
    const hasard = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      reperes[i * 3] = Math.random()
      reperes[i * 3 + 1] = Math.random()
      reperes[i * 3 + 2] = 0
      hasard[i] = Math.random()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.BufferAttribute(reperes, 3))
    g.setAttribute("hasard", new THREE.BufferAttribute(hasard, 1))
    const poussiere = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: { ...communs, taille: { value: new THREE.Vector2(1, 1) }, pixels: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          uniform sampler2D silhouette; uniform float depart, temps, pixels; uniform vec2 taille;
          attribute float hasard; varying vec3 vCouleur; varying float vVie;
          ${BRUIT}
          void main() {
            vec2 u = position.xy; vec4 c = textureLod(silhouette, u, 2.0);
            float avance = depart * 1.18 - 0.06, s = seuilDe(u);
            float vie = clamp((avance - s) * (1.6 + hasard), 0.0, 1.0);
            vec3 p = vec3((u.x - 0.5) * taille.x, (u.y - 0.5) * taille.y, 0.02);
            float a = hasard * 6.2831 + vie * 5.0;
            p.xy += vec2(cos(a), sin(a)) * vie * (0.25 + hasard * 0.7);
            p.y += vie * 0.7;
            p = mix(p, vec3(p.x * 1.5, p.y * 0.8 + 0.4, 2.0 + hasard * 6.5), vie * vie);
            vVie = c.a > 0.5 ? smoothstep(0.0, 0.06, vie) * (1.0 - smoothstep(0.62, 1.0, vie)) : 0.0;
            vCouleur = mix(vec3(1.0, 0.86, 0.72), vec3(1.0, 0.16, 0.02), smoothstep(0.0, 0.3, vie)) * 2.4;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = vVie > 0.0 ? pixels * (0.018 + hasard * 0.034) / -mv.z : 0.0;
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vCouleur; varying float vVie;
          void main() {
            float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
            gl_FragColor = vec4(vCouleur, vVie * smoothstep(0.5, 0.1, d));
          }
        `,
      }),
    )
    poussiere.frustumCulled = false
    return { materiau, poussiere, silhouette, photo }
  }, [tier])

  const fluide = useMemo(() => new Fluide(gl, ASPECT, tier === "high" ? 96 : 64), [gl, tier])
  useEffect(() => () => fluide.liberer(), [fluide])
  useEffect(
    () => () => {
      materiau.dispose()
      silhouette.dispose()
      photo.dispose()
      poussiere.geometry.dispose()
      ;(poussiere.material as THREE.ShaderMaterial).dispose()
    },
    [materiau, silhouette, photo, poussiere],
  )

  const memoire = useRef({
    rayon: new THREE.Raycaster(),
    plan: new THREE.Plane(),
    point: new THREE.Vector3(),
    normale: new THREE.Vector3(),
    avant: new THREE.Vector2(-1, -1),
    ici: new THREE.Vector2(),
    ecran: new THREE.Vector2(),
    immobile: 0,
    depuis: 0,
  })

  useFrame((etat, delta) => {
    const m = memoire.current
    const objet = carte.current
    if (!objet) return
    const dt = Math.min(delta, 0.033)
    const u = materiau.uniforms
    u.temps.value = etat.clock.elapsedTime
    u.depart.value = Math.max(depart.current, 1 - arrivee.current)
    u.nuit.value = THREE.MathUtils.damp(u.nuit.value, document.documentElement.dataset.lumiere === "nuit" ? 1 : 0, 3, dt)
    const grains = poussiere.material as THREE.ShaderMaterial
    grains.uniforms.taille.value.set(largeur, hauteur)
    grains.uniforms.pixels.value = etat.size.height * etat.viewport.dpr * 1.6
    poussiere.visible = u.depart.value > 0.001 && u.depart.value < 0.999
    if (u.depart.value > 0.98) return

    // Où le pointeur touche-t-il la photo ?
    objet.getWorldDirection(m.normale)
    objet.getWorldPosition(m.point)
    m.plan.setFromNormalAndCoplanarPoint(m.normale, m.point)
    m.rayon.setFromCamera(pointer.current, etat.camera)
    const bouge = m.ecran.distanceToSquared(pointer.current) > 1e-7
    m.ecran.copy(pointer.current)
    m.immobile = bouge ? 0 : m.immobile + dt
    m.depuis += dt
    let touche = false
    if (m.immobile < 0.1 && m.rayon.ray.intersectPlane(m.plan, m.point)) {
      objet.worldToLocal(m.point)
      m.ici.set(m.point.x / largeur + 0.5, m.point.y / hauteur + 0.5)
      touche = m.ici.x > -0.1 && m.ici.x < 1.1 && m.ici.y > -0.1 && m.ici.y < 1.1
    } else if (AU_DOIGT && m.immobile > 5 && arrivee.current > 0.98) {
      // Au doigt, rien n'invite à toucher : la lumière passe d'elle-même sur le visage
      const t = etat.clock.elapsedTime * 0.62
      m.ici.set(0.52 + Math.sin(t * 1.7) * 0.2, 0.69 + Math.sin(t * 2.3 + 1.2) * 0.17)
      touche = Math.sin(t * 0.8) > -0.1
    }
    if (touche) {
      if (m.avant.x >= 0 && m.avant.distanceTo(m.ici) < 0.45)
        fluide.verser(m.avant, m.ici, 0.16 + Math.min(0.5, m.avant.distanceTo(m.ici) * 6), 9)
      m.avant.copy(m.ici)
    } else m.avant.set(-1, -1)
    fluide.avancer(dt)
    u.masque.value = fluide.texture
  })

  return (
    <group>
      <mesh ref={carte} material={materiau} renderOrder={5}>
        <planeGeometry args={[largeur, hauteur]} />
      </mesh>
      <primitive object={poussiere} renderOrder={6} />
    </group>
  )
}
