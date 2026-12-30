import * as THREE from "three"
import { glslCommun, glslCordons, glslLumiere, type Communs } from "./commun.ts"
import { ruban } from "./fils.ts"
import { langues } from "./langues.ts"

const POLICE = "'Anybody Variable'"
/** Dans l'atlas : corps du texte rapporté à la hauteur d'une ligne, ligne de base, blanc autour des lettres. */
const CORPS = 0.7
const BASE = 0.74
const MARGE = 0.12

/** Passe à faux au démontage : ce qui se charge encore n'est alors plus utilisé. */
export type Vie = { active: boolean }

type Lettre = { bande: number; centre: number; demi: number; u0: number; u1: number }

/** Dessine chaque lettre à part. R : relief (0 au bord, 1 au cœur) ; A : la lettre. */
async function dessinerNoms(tier: "high" | "low") {
  const ligne = tier === "high" ? 176 : 112
  const corps = ligne * CORPS
  const police = `900 ${corps}px ${POLICE}`
  await document.fonts.load(police, langues.map((l) => l.nom).join(""))
  const toile = document.createElement("canvas")
  const ctx = toile.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  ctx.font = police
  const lettres: (Lettre & { signe: string; x: number })[] = []
  let large = 0
  langues.forEach(({ nom }, bande) => {
    let x = 0
    const signes = [...nom]
    signes.forEach((signe, i) => {
      const debut = ctx.measureText(signes.slice(0, i).join("")).width
      const avance = ctx.measureText(signe).width
      const boite = avance + corps * MARGE * 2
      lettres.push({ bande, signe, x, centre: (debut + avance / 2) / corps, demi: boite / 2 / corps, u0: x, u1: x + boite })
      x += Math.ceil(boite)
    })
    large = Math.max(large, x)
  })
  toile.width = Math.ceil(large / 4) * 4
  toile.height = ligne * langues.length
  ctx.font = police
  ctx.lineJoin = "round"
  const bord = corps * 0.15
  for (const l of lettres) {
    l.u0 /= toile.width
    l.u1 /= toile.width
    const x = l.x + corps * MARGE
    const y = ligne * (l.bande + BASE)
    ctx.save()
    ctx.beginPath()
    ctx.rect(l.x, ligne * l.bande, l.demi * 2 * corps, ligne)
    ctx.clip()
    ctx.fillStyle = "#fff"
    ctx.fillText(l.signe, x, y)
    ctx.globalCompositeOperation = "source-atop"
    for (let i = 12; i >= 1; i--) {
      const v = Math.round(255 * (i / 13))
      ctx.strokeStyle = `rgb(${v},${v},${v})`
      ctx.lineWidth = (bord * i) / 12
      ctx.strokeText(l.signe, x, y)
    }
    ctx.restore()
  }
  const texture = new THREE.CanvasTexture(toile)
  texture.colorSpace = THREE.NoColorSpace
  texture.anisotropy = 8
  return { texture, lettres }
}

const sommets = /* glsl */ `
${glslCommun}
${glslCordons}
attribute vec3 aLettre;   // bande, centre, demi-largeur
attribute vec2 aAtlas;
uniform float uCorps, uDepart, uBroderie;
varying vec2 vUv, vCorps;
varying vec3 vP, vN;
varying vec4 vClip;
varying float vBande, vBout, vTaille;
void main() {
  float c = aLettre.x;
  float xc = uDepart + aLettre.y * uCorps;
  float v = position.y * 0.5 + 0.5;
  float h = (v - ${(1 - BASE).toFixed(4)}) / ${CORPS.toFixed(4)};
  float l = (position.x * 2.0 - 1.0) * aLettre.z;
  // chaque lettre est rigide : posée sur son cordon, elle penche et grandit quand la voix passe dessous
  vec3 A = axe(c, xc);
  vec3 T = axe(c, xc + 0.10) - axe(c, xc - 0.10);
  float angle = atan(T.y, T.x) * 0.6;
  float grand = 1.0 + 0.20 * uVoix * parole(c, xc).x;
  vec2 e = vec2(l, h) * uCorps * grand;
  vec2 r = vec2(e.x * cos(angle) - e.y * sin(angle), e.x * sin(angle) + e.y * cos(angle));
  vec3 P = A + vec3(r.x, 0.135 + r.y, 0.21);
  vP = P;
  vN = vec3(-sin(angle) * 0.2, 0.0, 1.0);
  vUv = vec2(mix(aAtlas.x, aAtlas.y, position.x), 1.0 - (c + 1.0 - v) / 12.0);
  vCorps = vec2(l + aLettre.y, h);
  vBande = c;
  vBout = min(bout(c), abs(c - PREMIERE) < 0.5 ? uBroderie : 99.0) - P.x;
  vTaille = uCorps / (length(cameraPosition - P) * uPixel);
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
  vClip = gl_Position;
}
`

const fragments = /* glsl */ `
${glslCommun}
${glslLumiere}
uniform sampler2D tNoms;
varying vec2 vUv, vCorps;
varying vec3 vP, vN;
varying vec4 vClip;
varying float vBande, vBout, vTaille;
void main() {
  vec4 l = texture2D(tNoms, vUv);
  if (l.a < 0.02 || vBout < 0.0 || vP.x < uFront + 0.10) discard;
  vec2 e = vec2(0.004, 0.0015);
  float gx = texture2D(tNoms, vUv + vec2(e.x, 0.0)).r - texture2D(tNoms, vUv - vec2(e.x, 0.0)).r;
  float gy = texture2D(tNoms, vUv + vec2(0.0, e.y)).r - texture2D(tNoms, vUv - vec2(0.0, e.y)).r;
  // point passé : des fils serrés, à peine penchés
  float n = (vCorps.x + vCorps.y * 0.22) * 34.0;
  float net = 1.0 - smoothstep(0.16, 0.45, fwidth(n));
  float relief = smoothstep(40.0, 130.0, vTaille);
  float fil = fract(n) - 0.5;
  vec3 N = normalize(vN + vec3(-gx * 0.9 * relief + fil * 1.4 * net, -gy * 0.9 * relief + 0.10, 0.0));
  float creux = mix(mix(0.82, 0.50, relief), 1.0, smoothstep(0.0, 0.45, l.r));
  creux *= mix(1.0, mix(1.0, 0.42, smoothstep(0.20, 0.5, abs(fil))), net);
  vec3 V = normalize(cameraPosition - vP);
  vec3 c = eclairer(vP, N, normalize(vec3(-0.22, 1.0, 0.0)), V, uTeintes[int(vBande + 0.5)] * 1.12 + 0.015, 0.35, creux) * 1.12;
  c += uMetier * vec3(1.0, 0.78, 0.40) * (1.0 - smoothstep(0.0, 0.55, vP.x - uFront));
  c += vec3(1.0, 0.70, 0.28) * (1.0 - smoothstep(0.0, 0.22, vBout)) * 0.8;
  c *= exp(-max(length(cameraPosition - vP) - 16.0, 0.0) * 0.05);
  gl_FragColor = vec4(c * ombreTexte(vClip), l.a);
}
`

/** Les douze noms, brodés, posés chacun sur son cordon. */
export function creerNoms(communs: Communs, tier: "high" | "low", vie: Vie) {
  const geometrie = ruban(1)
  geometrie.instanceCount = 0
  const materiau = new THREE.ShaderMaterial({
    uniforms: {
      ...communs,
      tNoms: { value: null as THREE.Texture | null },
      uCorps: { value: 0.52 },
      uDepart: { value: -6 },
      /** Abscisse jusqu'où le premier nom est brodé */
      uBroderie: { value: -20 },
    },
    vertexShader: sommets,
    fragmentShader: fragments,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const objet = new THREE.Mesh(geometrie, materiau)
  objet.frustumCulled = false
  objet.renderOrder = 5
  objet.visible = false
  void dessinerNoms(tier).then((d) => {
    if (!d) return
    if (!vie.active) return d.texture.dispose()
    const lettres = new Float32Array(d.lettres.flatMap((l) => [l.bande, l.centre, l.demi]))
    const atlas = new Float32Array(d.lettres.flatMap((l) => [l.u0, l.u1]))
    geometrie.setAttribute("aLettre", new THREE.InstancedBufferAttribute(lettres, 3))
    geometrie.setAttribute("aAtlas", new THREE.InstancedBufferAttribute(atlas, 2))
    geometrie.instanceCount = d.lettres.length
    materiau.uniforms.tNoms.value = d.texture
  })
  const liberer = () => {
    materiau.uniforms.tNoms.value?.dispose()
  }
  return { objet, materiau, liberer }
}

/** Le mot que tissent les douze voix : « nkap », l'argent. `milieu` : l'espace entre k et a, de 0 à 1. */
export async function dessinerMot(etroit: boolean) {
  const police = `900 ${etroit ? "ultra-condensed" : "condensed"} 360px ${POLICE}`
  await document.fonts.load(police, "nkap")
  const toile = document.createElement("canvas")
  const ctx = toile.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  ctx.font = police
  const m = ctx.measureText("nkap")
  const gauche = m.actualBoundingBoxLeft
  const large = Math.ceil(gauche + m.actualBoundingBoxRight)
  const haut = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)
  const milieu = (ctx.measureText("nk").width + gauche) / large
  toile.width = large
  toile.height = haut
  ctx.font = police
  ctx.fillStyle = "#fff"
  ctx.fillText("nkap", gauche, m.actualBoundingBoxAscent)
  const texture = new THREE.CanvasTexture(toile)
  texture.colorSpace = THREE.NoColorSpace
  texture.anisotropy = 8
  return { texture, rapport: large / haut, milieu }
}
