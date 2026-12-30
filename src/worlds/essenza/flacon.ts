import * as THREE from "three"
import { rendreDansTexture } from "../rendu"
import { SOLEIL, type Communs, type Tier } from "./commun"
import { FLACON, PLATEAU } from "./nuanceurs"

/** Mêmes cotes que dans le nuanceur : rayon 1, demi-épaisseur 0,3, congé, bombé. */
const E = 0.3
const C = 0.235
const B = 0.055
export const RAYON_CADRAN = 0.845

/** Surface extérieure du verre. `angles` : portion de révolution ; `coupe` ferme une moitié par sa face plane. */
function surfaceVerre(segments: number, debut: number, longueur: number, coupe: -1 | 0 | 1) {
  const profil: [number, number][] = []
  for (let i = 0; i <= 5; i++) {
    const r = ((1 - C) * i) / 5
    profil.push([r, E - B * r * r])
  }
  for (let i = 1; i <= 14; i++) {
    const a = (Math.PI / 2) * (1 - i / 14)
    const r = 1 - C + C * Math.cos(a)
    profil.push([r, E - C + C * Math.sin(a) - B * r * r])
  }
  const tour = [...profil, ...profil.map(([r, z]) => [r, -z] as [number, number]).reverse()]
  const positions: number[] = []
  const index: number[] = []
  const n = tour.length
  for (let j = 0; j <= segments; j++) {
    const a = debut + (longueur * j) / segments
    for (const [r, z] of tour) positions.push(r * Math.cos(a), r * Math.sin(a), z)
  }
  for (let j = 0; j < segments; j++) {
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i
      const b = a + n
      index.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  if (coupe !== 0) {
    const base = positions.length / 3
    const bord = [...tour.map(([r, z]) => [r, z]), ...tour.map(([r, z]) => [-r, z]).reverse()]
    positions.push(0, 0, 0)
    for (const [y, z] of bord) positions.push(0, y, z)
    for (let i = 0; i < bord.length; i++) {
      const a = base + 1 + i
      const b = base + 1 + ((i + 1) % bord.length)
      if (coupe > 0) index.push(base, b, a)
      else index.push(base, a, b)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  g.setIndex(index)
  return g
}

/** Barre à arêtes adoucies, dans le plan du cadran, de `y0` à `y1`. */
function barre(largeur: number, y0: number, y1: number, epaisseur: number, biseau: number) {
  const w = largeur / 2 - biseau
  const forme = new THREE.Shape()
  forme.moveTo(-w, y0 + biseau).lineTo(w, y0 + biseau).lineTo(w, y1 - biseau).lineTo(-w, y1 - biseau).closePath()
  const g = new THREE.ExtrudeGeometry(forme, {
    depth: epaisseur - 2 * biseau,
    bevelSize: biseau,
    bevelThickness: biseau,
    bevelSegments: 2,
  })
  return g
}

/** Moitié d'un solide tourné autour de l'axe du flacon, fermée par une face plane, côté x > 0. */
function demiTourne(profil: [number, number][], segments: number) {
  const g = new THREE.LatheGeometry(
    profil.map(([x, y]) => new THREE.Vector2(x, y)),
    segments,
    0,
    Math.PI,
  ).toNonIndexed()
  const p = Array.from(g.getAttribute("position").array)
  const n = Array.from(g.getAttribute("normal").array)
  for (let i = 0; i < profil.length - 1; i++) {
    const [r0, y0] = profil[i]
    const [r1, y1] = profil[i + 1]
    p.push(0, y0, -r0, 0, y0, r0, 0, y1, r1, 0, y0, -r0, 0, y1, r1, 0, y1, -r1)
    for (let k = 0; k < 6; k++) n.push(-1, 0, 0)
  }
  g.dispose()
  const s = new THREE.BufferGeometry()
  s.setAttribute("position", new THREE.Float32BufferAttribute(p, 3))
  s.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3))
  return s
}

function arrondi(r: number, y0: number, y1: number, c: number, pas: number): [number, number][] {
  const l: [number, number][] = [[0, y0]]
  for (let i = 0; i <= pas; i++) {
    const a = -Math.PI / 2 + ((Math.PI / 2) * i) / pas
    l.push([r - c + c * Math.cos(a), y0 + c + c * Math.sin(a)])
  }
  for (let i = 0; i <= pas; i++) {
    const a = ((Math.PI / 2) * i) / pas
    l.push([r - c + c * Math.cos(a), y1 - c + c * Math.sin(a)])
  }
  l.push([0, y1])
  return l
}

/** Laque et métal : une couleur de fond, et les reflets des boîtes à lumière. */
export function matierePleine(communs: Communs, base: THREE.Color, f0: THREE.Color, instances = false) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      ...communs,
      uBase: { value: base },
      uF0: { value: f0 },
      uFeu: { value: new THREE.Color(0, 0, 0) },
      uBrillant: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vP, vN;
      void main() {
        mat4 m = modelMatrix;
        ${instances ? "m = m * instanceMatrix;" : ""}
        vP = (m * vec4(position, 1.0)).xyz;
        vN = mat3(m) * normal;
        gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBase, uF0, uFeu;
      uniform float uBrillant;
      varying vec3 vP, vN;
      ${PLATEAU}
      void main() {
        vec3 v = normalize(vP - cameraPosition);
        vec3 n = normalize(vN);
        if (dot(n, v) > 0.0) n = -n;
        vec3 f = uF0 + (1.0 - uF0) * pow(1.0 - max(-dot(n, v), 0.0), 5.0);
        vec3 c = uBase * (0.8 + 0.3 * dot(n, vec3(-0.42, 0.6, 0.68))) + uBrillant * f * salle(vP, reflect(v, n));
        gl_FragColor = vec4(grain(c + uFeu), 1.0);
      }
    `,
  })
}

export function creerFlacon(communs: Communs, tier: Tier) {
  const fin = tier === "high"
  const groupe = new THREE.Group()
  const defines = { EVENEMENTS: 7, PAS: fin ? 16 : 14, ECHANTILLONS: 4 }

  // —— Verre et liquide ——
  const matiereVerre = (coupe: number) =>
    new THREE.ShaderMaterial({
      defines,
      uniforms: { ...communs, uCoupe: { value: coupe }, uAiguilles },
      vertexShader: /* glsl */ `
        centroid varying vec3 vPos;
        varying vec3 vCam;
        void main() {
          vPos = position;
          vCam = transpose(mat3(modelMatrix)) * (cameraPosition - modelMatrix[3].xyz);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform mat4 modelMatrix;
        uniform vec3 uDiffus;
        uniform vec2 uPixel;
        uniform vec4 uAiguilles;
        centroid varying vec3 vPos;
        varying vec3 vCam;
        ${PLATEAU}
        ${FLACON}

        float segment(vec2 p, vec2 a) {
          return length(p - a * clamp(dot(p, a) / dot(a, a), 0.0, 1.0));
        }

        vec3 regard(vec3 ro, vec3 rd, mat3 R, vec3 O, float lod) {
          vec3 n = normaleExt(ro);
          int milieu = 0;
          if (uCoupe != 0.0 && abs(n.x) > 0.9995 && sdCav(ro) < 0.0) milieu = surface(ro) < 0.0 ? 2 : 1;
          float ind = milieu == 0 ? N_VERRE : (milieu == 2 ? N_LIQ : 1.0005);
          float F = fresnel(clamp(-dot(rd, n), 0.015, 1.0), 1.0 / ind);
          vec3 oeil = O + R * ro;
          vec3 c = F * salle(oeil, R * reflect(rd, n));
          vec3 p = ro, d = refract(rd, n, 1.0 / ind), T = vec3(1.0 - F);
          bool sorti = traverser(p, d, T, milieu);
          vec3 rm = R * rd;
          vec3 droit = oeil + rm * (Z_MUR - oeil.z) / min(rm.z, -0.05);
          c += T * (sorti ? fond(O + R * p, R * d, uPixel.x, lod, droit) : uPieceHaut * 0.6);

          // Masse du liquide : elle prend la lumière, et garde l'ombre des aiguilles.
          float masse = 1.0 - exp(-gLong * 4.5);
          vec2 h = ro.xy - vec2(0.13, -0.15);
          float ombre = min(segment(h, uAiguilles.xy * 0.72) - 0.02, segment(h, uAiguilles.zw * 0.48) - 0.035);
          float lum = 0.95 + 0.32 * dot(ro.xy, vec2(-0.66, 0.75));
          lum *= 1.0 - 0.4 * (1.0 - smoothstep(-0.02, 0.09, ombre));
          c += uDiffus * masse * lum;

          // Ménisque : le liquide remonte sur la paroi, la lumière s'y plie.
          float m = gBord;
          c *= 1.0 - 0.34 * exp(-pow((m + 0.006) / 0.0075, 2.0));
          c += (0.10 + 0.5 * uDiffus) * exp(-pow((m - 0.010) / 0.0065, 2.0));
          return c;
        }

        void main() {
          mat3 R = mat3(modelMatrix);
          vec3 O = modelMatrix[3].xyz;
          gHaut = normalize(vec3(R[0].y, R[1].y, R[2].y));
          vec3 dx = dFdx(vPos), dy = dFdy(vPos);
          float r = length(vPos.xy);
          float lod = uPixel.y + 1.6 * smoothstep(0.8, 0.98, r);
          vec3 c = vec3(0.0);
          vec4 s = vec4(0.0);
          // Premier tour : le rayon central. Puis quatre rayons par pixel là où le verre plie fort la lumière,
          // en moyenne pondérée contre les pics. Une seule boucle : le nuanceur se prépare deux fois plus vite.
          for (int i = 0; i <= ECHANTILLONS; i++) {
            vec2 o = i == 0 ? vec2(0.0)
              : vec2(i == 1 ? -0.125 : i == 2 ? 0.375 : i == 3 ? 0.125 : -0.375, i == 1 ? -0.375 : i == 2 ? -0.125 : i == 3 ? 0.375 : 0.125);
            vec3 q = vPos + dx * o.x + dy * o.y;
            vec3 k = regard(q, normalize(q - vCam), R, O, lod);
            if (i == 0) {
              c = k;
              if (r <= 0.72 && abs(gBord) >= 0.035 && uCoupe == 0.0) break;
            } else {
              float w = 1.0 / (1.0 + max(k.r, max(k.g, k.b)));
              s += vec4(k * w, w);
            }
          }
          if (s.a > 0.0) c = s.rgb / s.a;
          gl_FragColor = vec4(grain(c), 1.0);
        }
      `,
    })
  const uAiguilles = { value: new THREE.Vector4(0, 1, 0, 1) }
  const segments = fin ? 176 : 112
  const entier = new THREE.Mesh(surfaceVerre(segments, 0, Math.PI * 2, 0), matiereVerre(0))
  groupe.add(entier)
  const moities = [1, -1].map((coupe) => {
    const m = new THREE.Mesh(
      surfaceVerre(segments / 2, coupe > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI, coupe as 1 | -1),
      matiereVerre(coupe),
    )
    m.visible = false
    return m
  })

  // —— Bouchon, col ——
  const laque = matierePleine(communs, new THREE.Color(), new THREE.Color(0.05, 0.05, 0.05))
  const metal = matierePleine(communs, new THREE.Color(), new THREE.Color())
  const tournage = fin ? 40 : 24
  const gBouchon = demiTourne(arrondi(0.2, 1.115, 1.62, 0.032, fin ? 5 : 3), tournage)
  const gCol = demiTourne(
    [
      [0.158, 0.95],
      [0.158, 1.062],
      [0.15, 1.07],
      [0.15, 1.078],
      [0.158, 1.086],
      [0.158, 1.135],
      [0.142, 1.146],
      [0.062, 1.146],
      [0.062, 1.215],
      [0.05, 1.226],
      [0, 1.226],
    ],
    tournage,
  )
  // Deux moitiés de chaque pièce : fermées, elles se confondent ; à minuit, chacune suit son côté.
  const cotes = [-1, 1].map((s) => {
    const cote = new THREE.Group()
    const bouchon = new THREE.Mesh(gBouchon, laque)
    const col = new THREE.Mesh(gCol, metal)
    if (s < 0) {
      bouchon.rotation.y = Math.PI
      col.rotation.y = Math.PI
    }
    const enveloppe = new THREE.Group()
    enveloppe.add(bouchon)
    cote.add(enveloppe, col)
    groupe.add(cote)
    return { cote, enveloppe }
  })
  cotes[0].cote.add(moities[0])
  cotes[1].cote.add(moities[1])

  // —— Aiguilles et index ——
  const encre = matierePleine(communs, new THREE.Color(), new THREE.Color(0.045, 0.045, 0.045))
  const gHeure = barre(0.066, -0.075, 0.49, 0.03, 0.007)
  const gMinute = barre(0.036, -0.085, 0.75, 0.024, 0.006)
  const gMoyeu = new THREE.CylinderGeometry(0.056, 0.06, 0.085, fin ? 40 : 24).rotateX(Math.PI / 2)
  const heure = new THREE.Mesh(gHeure, encre)
  const minute = new THREE.Mesh(gMinute, encre)
  const moyeu = new THREE.Mesh(gMoyeu, encre)
  heure.position.z = E + 0.012
  minute.position.z = E + 0.05
  moyeu.position.z = E + 0.042
  groupe.add(heure, minute, moyeu)

  const encreIndex = matierePleine(communs, encre.uniforms.uBase.value, encre.uniforms.uF0.value, true)
  const gIndex = barre(1, -0.5, 0.5, 0.02, 0.001)
  const zIndex = E - B * RAYON_CADRAN * RAYON_CADRAN - 0.012
  const m4 = new THREE.Matrix4()
  const index = [-1, 1].map((s, c) => {
    const lot = new THREE.InstancedMesh(gIndex, encreIndex, 6)
    // À droite de 5 h à midi, à gauche de 11 h à 6 h : la dernière marque, sur l'axe, disparaît dans la fente.
    for (let i = 0; i < 6; i++) {
      const h = s > 0 ? 5 - i : 11 - i
      const long = h % 3 === 0
      m4.makeRotationZ((-h * Math.PI) / 6)
      m4.multiply(new THREE.Matrix4().makeTranslation(0, RAYON_CADRAN, zIndex))
      m4.scale(new THREE.Vector3(long ? 0.034 : 0.021, long ? 0.115 : 0.066, 1))
      lot.setMatrixAt(i, m4)
    }
    lot.frustumCulled = false
    cotes[c].cote.add(lot)
    return lot
  })

  // —— Caustique : une nappe de rayons part de la lumière, traverse le flacon et se pose sur le mur ——
  const taille = fin ? 512 : 256
  const carte = new THREE.WebGLRenderTarget(taille, taille, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
  })
  communs.uCaustique.value = carte.texture
  const nappe = new THREE.BufferGeometry()
  {
    const na = fin ? 128 : 80
    const nr = fin ? 52 : 32
    const p: number[] = []
    const ix: number[] = []
    for (let i = 0; i <= nr; i++) {
      const u = i / nr
      const r = u < 0.45 ? (u / 0.45) * 0.74 : 0.74 + ((u - 0.45) / 0.55) * 0.275
      for (let j = 0; j < na; j++) p.push(r * Math.cos((j / na) * Math.PI * 2), r * Math.sin((j / na) * Math.PI * 2), 0)
    }
    for (let i = 0; i < nr; i++)
      for (let j = 0; j < na; j++) {
        const a = i * na + j
        const b = i * na + ((j + 1) % na)
        ix.push(a, a + na, b, b, a + na, b + na)
      }
    nappe.setAttribute("position", new THREE.Float32BufferAttribute(p, 3))
    nappe.setIndex(ix)
  }
  const uMatrice = { value: new THREE.Matrix4() }
  const matiereNappe = new THREE.ShaderMaterial({
    defines,
    uniforms: { ...communs, uCoupe: { value: 0 }, uMatrice, uSoleil: { value: SOLEIL }, uResolution: { value: taille } },
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    vertexShader: /* glsl */ `
      #define Z_MUR (-1.7)
      uniform mat4 uMatrice;
      uniform vec3 uSoleil, uCadreCaustique;
      varying vec2 vSource;
      varying vec3 vTeinte;
      ${FLACON}
      void main() {
        mat3 R = mat3(uMatrice);
        gHaut = normalize(vec3(R[0].y, R[1].y, R[2].y));
        vec3 d = transpose(R) * uSoleil;
        vec3 o = vec3(position.xy, 0.0) - d * 1.3;
        float t = 0.0, h = 1.0;
        for (int i = 0; i < 24; i++) {
          h = sdExt(o + d * t);
          if (h < 0.0008 || t > 2.6) break;
          t += h;
        }
        vec3 p = o + d * t, dir = d, T = vec3(0.0);
        if (h < 0.004) {
          vec3 n = normaleExt(p);
          float F = fresnel(max(-dot(d, n), 0.02), 1.0 / N_VERRE);
          T = vec3(1.0 - F);
          dir = refract(d, n, 1.0 / N_VERRE);
          if (!traverser(p, dir, T, 0)) { T = vec3(0.0); dir = d; }
        }
        vec3 pm = (uMatrice * vec4(p, 1.0)).xyz, dm = R * dir;
        if (dm.z > -0.12) { T = vec3(0.0); dm = uSoleil; }
        vec2 q = pm.xy + dm.xy * (Z_MUR - pm.z) / dm.z;
        vSource = position.xy;
        vTeinte = T;
        gl_Position = vec4((q - uCadreCaustique.xy) / uCadreCaustique.z, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCadreCaustique;
      uniform float uResolution;
      varying vec2 vSource;
      varying vec3 vTeinte;
      void main() {
        float pixel = 2.0 * uCadreCaustique.z / uResolution;
        vec2 a = dFdx(vSource), b = dFdy(vSource);
        float densite = abs(a.x * b.y - a.y * b.x) / (pixel * pixel);
        vec3 c = vTeinte * min(densite, 6.0);
        if (!(c.r + c.g + c.b < 60.0)) c = vec3(0.0);
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  })
  const voile = new THREE.Mesh(nappe, matiereNappe)
  voile.frustumCulled = false
  const sceneCaustique = new THREE.Scene()
  sceneCaustique.background = new THREE.Color(0, 0, 0)
  sceneCaustique.add(voile)

  const libres = [entier, ...moities]
  return {
    groupe,
    entier,
    moities,
    cotes,
    laque,
    metal,
    encre,
    encreIndex,
    heure,
    minute,
    moyeu,
    index,
    uAiguilles,
    dessinerCaustique(gl: THREE.WebGLRenderer, camera: THREE.Camera) {
      groupe.updateWorldMatrix(true, false)
      uMatrice.value.copy(groupe.matrixWorld)
      return rendreDansTexture(gl, sceneCaustique, camera, carte)
    },
    liberer() {
      for (const m of libres) {
        m.geometry.dispose()
        m.material.dispose()
      }
      for (const g of [gBouchon, gCol, gHeure, gMinute, gMoyeu, gIndex, nappe]) g.dispose()
      for (const m of [laque, metal, encre, encreIndex, matiereNappe]) m.dispose()
      for (const l of index) l.dispose()
      carte.dispose()
    },
  }
}
