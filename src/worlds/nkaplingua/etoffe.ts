import * as THREE from "three"
import { glslCommun, glslLumiere, glslPose, type Communs } from "./commun.ts"
import { DEMI_HAUTEUR, TELEPHONE } from "./mesures.ts"
import { dessinerMot, type Vie } from "./noms.ts"
import { textureMotif } from "./textures.ts"

const sommets = /* glsl */ `
${glslCommun}
${glslPose}
varying vec2 vQ;
varying vec3 vP, vN, vTx, vTy;
varying vec4 vClip;
varying vec2 vPli;
void main() {
  vec2 q = position.xy;
  vec3 P = etoffe(q);
  const float d = 0.03;
  float sx = q.x < 0.0 ? -1.0 : 1.0;
  vec3 dx = (etoffe(q + vec2(sx * d, 0.0)) - P) * sx;
  vec3 dy = etoffe(q + vec2(0.0, d)) - P;
  vTx = normalize(dx);
  vTy = normalize(dy);
  vN = normalize(cross(dx, dy));
  vQ = q;
  vP = P;
  vPli = vec2(P.z, ouverture(q.y));
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
  vClip = gl_Position;
}
`

const fragments = /* glsl */ `
${glslCommun}
${glslLumiere}
uniform sampler2D tMotif, tMot;
uniform vec4 uMotCadre;   // gauche, haut, largeur, hauteur
uniform vec3 uFondA, uFondB, uIndigo, uIndigoB, uOr, uCreme;
varying vec2 vQ;
varying vec3 vP, vN, vTx, vTy;
varying vec4 vClip;
varying vec2 vPli;

const vec3 TEL = vec3(${TELEPHONE.l}.0, ${TELEPHONE.h}.0, ${TELEPHONE.r}.0);

float telephone(vec2 p) {
  vec2 e = abs(p) - TEL.xy + TEL.z;
  return min(max(e.x, e.y), 0.0) + length(max(e, 0.0)) - TEL.z;
}
vec2 versBord(vec2 p) {
  vec2 e = abs(p) - TEL.xy + TEL.z;
  vec2 n = e.x > 0.0 && e.y > 0.0 ? normalize(e) : (e.x > e.y ? vec2(1, 0) : vec2(0, 1));
  return n * sign(p);
}

/** Hauteur de la barre de voix affichée dans le téléphone, en fils. */
float barre(float k, float b) {
  float s = k * 0.66 + uTemps * 0.9;
  return 0.62 + 5.0 * textureLod(tVoix, vec2(s / 17.0 + b * 0.173, (b + 0.5) / 12.0), 0.0).r;
}

/** Vaut 1 si la bande est passée du motif au mot : chaque voix bascule à son heure, comme une navette. */
float bascule(vec2 g) {
  float b = clamp(floor((g.y - 24.0) / 12.0), 0.0, 11.0);
  float sens = mod(b, 2.0) < 0.5 ? 1.0 : -1.0;
  return step(clamp(g.x * sens / 330.0 + 0.5, 0.0, 1.0) * 0.8 + 0.02, uMot * 1.65 - 0.8 * hasard(b + 2.0));
}
float mot(vec2 g, float pas) {
  vec2 uv = (vec2(g.x, 96.0 - g.y) * PAS - uMotCadre.xy) / uMotCadre.zw + vec2(0.0, 1.0);
  vec2 dedans = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return textureLod(tMot, uv, log2(max(pas * PAS / uMotCadre.z * float(textureSize(tMot, 0).x), 1.0))).a * dedans.x * dedans.y;
}

/** Vaut 1 si, à ce croisement, un fil de couleur passe dessus. */
float dessus(vec2 id) {
  float v = 0.0;
  if (bascule(id + 0.5) > 0.5) {
    v = step(0.5, mot(id + 0.5, 1.0));
  } else {
    vec2 p = vec2(mod(id.x, 144.0) - 71.5, id.y - 95.5);
    float d = telephone(p);
    float rang = id.y - 24.0;
    float b = floor(rang / 12.0);
    float l = rang - b * 12.0;
    float n = p.x + 200.5;
    if (d > 2.6) {
      v = texelFetch(tMotif, ivec2(int(mod(id.x, 144.0)), int(clamp(id.y, 0.0, 191.0))), 0).r;
    } else if (d < -5.6 && b > -0.5 && b < 11.5 && l < 10.5 && abs(p.x) < 30.0 && mod(n, 4.0) < 2.5) {
      v = step(abs(l - 5.0), barre(floor(n / 4.0), b));
    }
  }
  return v;
}

void main() {
  if (vQ.x > uFront) discard;
  vec2 g = vec2(vQ.x, 16.0 / 3.0 - vQ.y) * 18.0;
  vec2 pas = fwidth(g);
  // les fils ne sont jamais tout à fait droits
  g.y += 0.55 * (bruit(g * vec2(0.07, 0.10)) - 0.5) + 0.22 * (bruit(g * vec2(0.24, 0.31) + 9.0) - 0.5);
  g.x += 0.45 * (bruit(g * vec2(0.10, 0.06) + 31.0) - 0.5);
  vec2 id = floor(g);
  vec2 f = g - id - 0.5;
  float fw = max(pas.x, pas.y);
  float net = 1.0 - smoothstep(0.15, 0.50, fw);

  vec2 p = vec2(mod(g.x, 144.0) - 72.0, g.y - 96.0);
  float change = bascule(id + 0.5);
  float d = mix(telephone(p), 60.0, change);
  float dedans = 1.0 - smoothstep(-2.0, -1.0, d);
  float rang = id.y - 24.0;
  float b = clamp(floor(rang / 12.0), 0.0, 11.0);

  vec3 N0 = normalize(gl_FrontFacing ? vN : -vN);
  vec3 Tx = normalize(vTx), Ty = normalize(vTy);
  vec3 V = normalize(cameraPosition - vP);

  // couleur de fond : toghu noir vert dehors, ndop indigo dans le téléphone
  float debout = mod(id.x + id.y, 2.0);
  vec3 trame = mix(uFondA, uIndigo, dedans);
  vec3 chaine = mix(uFondB, uIndigoB, dedans);
  vec3 moyenne = mix(trame, chaine, 0.5);
  float grain = hasard(id.y * 1.3 + 7.0) * 0.5 + hasard(id.x * 0.7 + 3.0) * 0.5;

  float n = dessus(id);
  vec4 brode = textureLod(tMotif, vec2(g.x / 144.0, g.y / 192.0), log2(max(fw, 1.0))) * step(2.6, d);
  vec4 brodeNet = d > 2.6 ? texelFetch(tMotif, ivec2(int(mod(id.x, 144.0)), int(clamp(id.y, 0.0, 191.0))), 0) : vec4(0.0);

  vec3 teinte;
  vec3 pente = vec3(0.0);     // inclinaison du fil : x le long de la chaîne, y le long de la trame
  float creux = 1.0, soie = 0.35;
  vec3 T = Tx;

  float relief = max(max(n, brodeNet.g), brodeNet.b);
  if (relief > 0.5) {
    teinte = n > 0.5 ? uTeintes[int(b + 0.5)] : (brodeNet.g > 0.5 ? uOr : uCreme);
    // long flotté de couleur, pincé tous les cinq fils
    float a = mod(g.x + 2.0 * id.y, 5.0) - 0.5;
    a -= 5.0 * floor((a + 2.5) / 5.0);
    float e = exp(-a * a * 3.2);
    pente.x = -4.6 * a * e;
    pente.y = -f.y * 2.0;
    creux = mix(1.0, 0.30, smoothstep(0.26, 0.52, abs(f.y))) * (1.0 - 0.50 * e);
    soie = 1.0;
  } else {
    // fond : toile, un fil dessus, un fil dessous
    if (debout < 0.5) {
      teinte = trame;
      pente = vec3(f.x * 1.9, -f.y * 0.9, 0.0);
      creux = mix(1.0, 0.30, smoothstep(0.22, 0.52, abs(f.x)));
      T = Ty;
    } else {
      teinte = chaine;
      pente = vec3(f.x * 0.9, -f.y * 1.9, 0.0);
      creux = mix(1.0, 0.30, smoothstep(0.22, 0.52, abs(f.y)));
    }
    #ifdef FIN
    // ombre portée des flottés voisins, du côté de la lumière
    float og = dessus(id + vec2(-1.0, 0.0)), oh = dessus(id + vec2(0.0, -1.0));
    creux *= 1.0 - 0.62 * max(og * (1.0 - smoothstep(-0.5, 0.35, f.x)), oh * (1.0 - smoothstep(-0.5, 0.35, f.y)));
    #endif
  }
  teinte *= 0.84 + 0.32 * grain;

  // de loin, la moyenne du tissage
  float couvre = change > 0.5 ? mot(g, fw) : (d > 2.6 ? brode.r : n * 0.92);
  vec3 loinTeinte = mix(moyenne, uTeintes[int(b + 0.5)], couvre);
  loinTeinte = mix(loinTeinte, uOr, brode.g);
  loinTeinte = mix(loinTeinte, uCreme, brode.b);
  teinte = mix(loinTeinte, teinte, net);
  creux = mix(0.74, creux, net);
  pente *= net;

  // le cadre du téléphone : une broderie d'or en relief, au point passé
  float cadre = clamp((1.7 - abs(d + 1.5)) / max(fw, 0.02) + 0.5, 0.0, 1.0);
  float ecoute = (1.0 - change) * clamp((1.5 - length(vec2(max(abs(p.x) - 6.0, 0.0), p.y + 75.0))) / max(fw, 0.02) + 0.5, 0.0, 1.0);
  float or = max(cadre, ecoute);
  if (or > 0.0) {
    vec2 bord = cadre > 0.0 ? versBord(p) : vec2(0.0, sign(p.y + 75.0));
    float u = cadre > 0.0 ? (d + 1.5) / 1.7 : abs(p.y + 75.0) / 1.5;
    float long1 = abs(bord.x) > 0.99 ? p.y : (abs(bord.y) > 0.99 ? p.x : atan(p.y, p.x) * 60.0);
    float point = abs(fract(long1 * 0.9 + u * 0.35) - 0.5) * 2.0;
    vec3 po = vec3(bord.x, -bord.y, 0.0) * clamp(u, -1.0, 1.0) * 1.15;
    float fp = net * (point - 0.5) * 1.1;
    po += vec3(bord.y, bord.x, 0.0) * fp;
    teinte = mix(teinte, uOr * 1.04, or);
    pente = mix(pente, po, or);
    creux = mix(creux, mix(0.42, 1.0, smoothstep(0.0, 0.45, point * net + 1.0 - net)) * mix(0.55, 1.0, sqrt(max(0.0, 1.0 - u * u))), or);
    T = normalize(mix(T, Tx * bord.x + Ty * -bord.y, or));
    soie = mix(soie, 1.5, or);
  }
  // l'ombre du cadre sur le fond
  creux *= 1.0 - 0.45 * (1.0 - or) * (1.0 - smoothstep(0.0, 2.6, abs(d + 1.5) - 1.6));

  vec3 N = normalize(N0 + Tx * pente.x * 0.72 + Ty * pente.y * 0.72);

  // les plis du rideau : le fond des creux ne voit pas la lumière
  float r = vPli.y;
  creux *= mix(1.0, smoothstep(-0.46, 0.30, vPli.x), 0.86 * r);

  vec3 c = eclairer(vP, N, T, V, teinte, soie, creux);

  // la lueur traverse la toile entre les fils, puis à travers le coton
  float jour = smoothstep(0.30, 0.46, abs(f.x)) * smoothstep(0.30, 0.46, abs(f.y)) * (1.0 - relief);
  float s = abs(vP.x);
  c += uPorte * LUEUR * (jour * net * 2.2 + 0.05 * (teinte + 0.2)) * exp(-s * 0.85 - vP.y * vP.y * 0.03) * (1.0 - 0.5 * r);

  float loin = length(cameraPosition - vP);
  c *= exp(-max(loin - 17.5, 0.0) * 0.08);
  gl_FragColor = vec4(c * ombreTexte(vClip), 1.0);
}
`

/** Deux demi-grilles qui se touchent au milieu : la fente peut s'ouvrir sans étirer de triangle. */
function grille(large: number, haut: number, nx: number, ny: number) {
  const moitie = nx / 2
  const parLigne = 2 * (moitie + 1)
  const position = new Float32Array(parLigne * (ny + 1) * 3)
  const index = new Uint16Array(nx * ny * 6)
  let o = 0
  let k = 0
  for (let j = 0; j <= ny; j++) {
    const y = haut / 2 - (haut * j) / ny
    for (let i = 0; i < parLigne; i++) {
      const x = i <= moitie ? (-large / 2) * (1 - i / moitie) - 1e-4 : (large / 2) * ((i - moitie - 1) / moitie) + 1e-4
      position[o++] = x
      position[o++] = y
      o++
      if (j < ny && i !== moitie && i < parLigne - 1) {
        const a = j * parLigne + i
        const c = a + parLigne
        index[k++] = a
        index[k++] = c
        index[k++] = a + 1
        index[k++] = c
        index[k++] = c + 1
        index[k++] = a + 1
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.BufferAttribute(position, 3))
  g.setIndex(new THREE.BufferAttribute(index, 1))
  return g
}

/** L'étoffe : une grille tendue, dont le tissage et le motif sont calculés fil par fil. */
export function creerEtoffe(communs: Communs, tier: "high" | "low", vie: Vie) {
  const large = 20
  const [nx, ny] = tier === "high" ? [320, 88] : [220, 48]
  const geometrie = grille(large, DEMI_HAUTEUR * 2, nx, ny)
  const materiau = new THREE.ShaderMaterial({
    uniforms: {
      ...communs,
      tMotif: { value: textureMotif() as THREE.Texture },
      tMot: { value: null as THREE.Texture | null },
      uMotCadre: { value: new THREE.Vector4(-7, 3.6, 14, 7.2) },
      uFondA: { value: new THREE.Color("#12302A") },
      uFondB: { value: new THREE.Color("#0C1F1E") },
      uIndigo: { value: new THREE.Color("#2C3D78") },
      uIndigoB: { value: new THREE.Color("#1C2856") },
      uOr: { value: new THREE.Color("#F0C45B") },
      uCreme: { value: new THREE.Color("#F6F5EE") },
    },
    defines: tier === "high" ? { FIN: 1 } : {},
    vertexShader: sommets,
    fragmentShader: fragments,
    side: THREE.DoubleSide,
  })
  const objet = new THREE.Mesh(geometrie, materiau)
  objet.frustumCulled = false
  // proportions du mot, connues une fois la police chargée
  const forme = { rapport: 2, milieu: 0.5 }
  void dessinerMot(tier === "low").then((m) => {
    if (!m) return
    if (!vie.active) return m.texture.dispose()
    forme.rapport = m.rapport
    forme.milieu = m.milieu
    materiau.uniforms.tMot.value = m.texture
  })
  const liberer = () => {
    materiau.uniforms.tMot.value?.dispose()
    materiau.uniforms.tMotif.value.dispose()
  }
  return { objet, materiau, forme, liberer }
}
