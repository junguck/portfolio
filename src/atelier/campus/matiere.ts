import * as THREE from "three"

/** Rôles des surfaces, dans l'ordre écrit par la préparation des modèles. */
const ROLES: [couleur: string, rugosite: number][] = [
  ["#EFE8DC", 0.85], // blanc
  ["#E09A6B", 0.85], // abricot
  ["#9BB4C2", 0.7], // bleu
  ["#A79C8E", 0.95], // pierre
  ["#8C3B34", 0.6], // rouge
  ["#A38A35", 0.55], // moutarde
  ["#DAD7D0", 0.45], // métal
  ["#33312F", 0.7], // sombre
  ["#E6DFD2", 0.9], // intérieur
  ["#FFF3DC", 0.6], // plafonnier
  ["#D9C6A5", 0.8], // sol : dessus du socle
  ["#E3DCCF", 0.85], // claustra
  ["#8FB0BD", 0.1], // vitre
  ["#6F7F74", 0.8], // vert
  ["#4A2716", 0.7], // bois
]

export type Commun = Record<
  "uMontage" | "uCiel" | "uCielTeinte" | "uLampes" | "uCouleur" | "uLumiere",
  THREE.IUniform
>

export const creerCommun = (): Commun => ({
  uMontage: { value: 0 },
  uCiel: { value: 1 },
  uCielTeinte: { value: new THREE.Color("#dfe9f2") },
  uLampes: { value: new THREE.Vector2(0, 0) },
  uCouleur: { value: 1 },
  uLumiere: { value: null },
})

/** Les pièces descendent une à une, de bas en haut. */
const MONTAGE = /* glsl */ `
attribute vec4 _info;
uniform float uMontage;
float tombe(){
  float t = clamp(uMontage * 1.75 - (_info.y / 255.) * .75, 0., 1.);
  float e = 1. - pow(1. - t, 3.);
  return t <= 0. ? 9. : (1. - e) * .4;
}`

const CLAUSTRA = /* glsl */ `
float claustra(vec2 p){
  vec2 q = vec2(p.x + p.y, p.x - p.y) * 2.;
  vec2 d = abs(fract(q + .5) - .5);
  vec2 c = abs(fract(p + .5) - .5);
  float trou = .27 - max(d.x, d.y);
  return max(c.x, c.y) < .2 ? -.1 : trou;
}`

export function creerMatiere(commun: Commun, ajoure: boolean) {
  const matiere = new THREE.MeshStandardMaterial({ side: ajoure ? THREE.DoubleSide : THREE.FrontSide, metalness: 0 })
  const palette = ROLES.map(([c]) => new THREE.Color(c))
  const rugosites = ROLES.map(([, r]) => r)
  matiere.customProgramCacheKey = () => `campus-${ajoure}`
  matiere.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, commun, { uPalette: { value: palette }, uRugosites: { value: rugosites } })
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>
        ${MONTAGE}
        attribute vec2 lum; ${ajoure ? "attribute vec2 motif; varying vec2 vMotif;" : ""}
        varying vec2 vLum; varying vec3 vP; varying vec3 vNo; varying float vRole; varying float vChute;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vLum = lum; vP = position; vNo = normal; vRole = _info.x; ${ajoure ? "vMotif = motif;" : ""}
        vChute = tombe(); transformed.y += vChute;`)
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform vec3 uPalette[15]; uniform float uRugosites[15];
        uniform sampler2D uLumiere; uniform float uCiel, uCouleur; uniform vec3 uCielTeinte; uniform vec2 uLampes;
        varying vec2 vLum; varying vec3 vP; varying vec3 vNo; varying float vRole; varying float vChute;
        ${ajoure ? "varying vec2 vMotif;" + CLAUSTRA : ""}
        float hasard(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        vec2 hasard2(vec2 p){ return vec2(hasard(p), hasard(p + 17.3)); }
        /* Moellons irréguliers : distance au joint et teinte de la pierre. */
        vec2 moellons(vec2 p){
          vec2 n = floor(p), f = fract(p); float d1 = 9., d2 = 9., id = 0.;
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j)); vec2 o = hasard2(n + g) * .8 + .1; float d = length(g + o - f);
            if (d < d1) { d2 = d1; d1 = d; id = hasard(n + g + 3.); } else if (d < d2) d2 = d;
          }
          return vec2(d2 - d1, id);
        }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        if (vChute > 8.) discard;
        ${ajoure ? "if (claustra(vMotif) > 0.) discard;" : ""}
        int role = int(vRole + .5);
        vec3 na = abs(normalize(vNo));
        vec2 pl = na.y > .7 ? vP.xz : (na.x > na.z ? vP.zy : vP.xy);
        vec3 teinte = uPalette[role];
        float net = 1. - smoothstep(.0015, .006, fwidth(pl.x) + fwidth(pl.y));
        if (role == 3) {
          vec2 m = moellons(pl * 52.);
          teinte = mix(vec3(.80, .77, .72), mix(vec3(.30, .26, .235), vec3(.60, .55, .49), m.y), smoothstep(.04, .13, m.x));
        } else if (role == 5) {
          teinte *= 1. - net * .28 * smoothstep(-.3, .9, sin(pl.x * 700.));
        } else if (role == 10) {
          float veine = sin(vP.z * 46. + sin(vP.x * 7.) * 1.4 + sin(vP.z * 9.) * 3.);
          teinte = mix(teinte, vec3(.80, .66, .47), .22 + .13 * veine);
          teinte *= .97 + .05 * hasard(floor(vP.xz * 420.));
        } else if (role == 13) {
          teinte *= 1. - net * .16 * step(.8, fract(pl.x * 26.));
        }
        vec3 carton = role == 10 ? teinte : (role == 7 || role == 14 ? vec3(.52, .47, .41) : (role == 6 || role == 11 || role == 4 ? vec3(.80, .75, .67) : vec3(.88, .845, .775)));
        carton *= .97 + .05 * hasard(floor(pl * 520.));
        diffuseColor.rgb = mix(carton, teinte, uCouleur);`)
      .replace("#include <roughnessmap_fragment>", `float roughnessFactor = mix(.95, uRugosites[role], uCouleur);`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        if (role == 9) totalEmissiveRadiance += vec3(1., .86, .62) * max(uLampes.x, uLampes.y) * 1.5;`)
      .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>
        {
          vec3 cuit = texture2D(uLumiere, vLum).rgb; cuit *= cuit;
          irradiance += PI * uCielTeinte * uCiel * cuit.r;
          irradiance += PI * (vec3(1., .72, .42) * cuit.g * uLampes.x + vec3(1., .80, .54) * cuit.b * uLampes.y) * 2.;
        }`)
  }
  return matiere
}

export function creerProfondeur(commun: Commun, ajoure: boolean) {
  const matiere = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })
  matiere.customProgramCacheKey = () => `campus-ombre-${ajoure}`
  matiere.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, commun)
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${MONTAGE}\nvarying float vChute; ${ajoure ? "attribute vec2 motif; varying vec2 vMotif;" : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvChute = tombe(); transformed.y += vChute; ${ajoure ? "vMotif = motif;" : ""}`)
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying float vChute; ${ajoure ? `varying vec2 vMotif; ${CLAUSTRA}` : ""}`)
      .replace("#include <map_fragment>", `#include <map_fragment>\nif (vChute > 8.) discard; ${ajoure ? "if (claustra(vMotif) > 0.) discard;" : ""}`)
  }
  return matiere
}

export const creerVitre = (commun: Commun) =>
  new THREE.ShaderMaterial({
    uniforms: commun,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `${MONTAGE}
      varying vec3 vN, vV; varying float vChute;
      void main(){ vChute = tombe(); vec4 m = modelMatrix * vec4(position + vec3(0., vChute, 0.), 1.);
        vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - m.xyz; gl_Position = projectionMatrix * viewMatrix * m; }`,
    fragmentShader: /* glsl */ `uniform vec3 uCielTeinte; uniform float uCiel, uCouleur; varying vec3 vN, vV; varying float vChute;
      void main(){ if (vChute > 8.) discard;
        vec3 V = normalize(vV); vec3 N = normalize(vN); N *= sign(dot(N, V));
        float f = .1 + .75 * pow(1. - max(dot(N, V), 0.), 3.);
        vec3 R = reflect(-V, N);
        vec3 c = uCielTeinte * uCiel * mix(.35, 1.1, smoothstep(-.2, .7, R.y));
        gl_FragColor = vec4(c, f * mix(.35, 1., uCiel) * mix(.5, 1., uCouleur));
        #include <colorspace_fragment>
      }`,
  })
