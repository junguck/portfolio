import * as THREE from "three"
import { rendreDansTexture } from "../rendu"
import { geometrieChiffres } from "./chiffres"
import type { Communs, Tier } from "./commun"
import { heures } from "./couleurs"
import { BATTANTS, PLATEAU, Z_MUR } from "./nuanceurs"

const LARGEUR = 16
const HAUTEUR = 11

/** Le mur en deux battants, les chiffres en relief, et la lumière qui attend derrière. */
export function creerDecor(communs: Communs, tier: Tier) {
  const groupe = new THREE.Group()
  const uBlocs = { value: heures.map(() => new THREE.Vector4()) }

  const mur = new THREE.BufferGeometry()
  const L = LARGEUR
  const H = HAUTEUR
  mur.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([-L, -H, 0, 0, -H, 0, 0, H, 0, -L, H, 0, 0, -H, 0, L, -H, 0, L, H, 0, 0, H, 0], 3),
  )
  mur.setAttribute("cote", new THREE.Float32BufferAttribute([-1, -1, -1, -1, 1, 1, 1, 1], 1))
  mur.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7])
  const matiereMur = new THREE.ShaderMaterial({
    uniforms: communs,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      #define Z_MUR ${Z_MUR.toFixed(3)}
      attribute float cote;
      uniform vec4 uPorte;
      varying vec2 vP;
      ${BATTANTS}
      void main() {
        vP = position.xy;
        gl_Position = projectionMatrix * viewMatrix * vec4(battre(vec3(position.xy, Z_MUR), cote), 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vP;
      ${PLATEAU}
      void main() {
        float px = 0.75 * length(fwidth(vP));
        vec3 c = teinteMur(vP, px) * (1.0 - ombreChiffres(vP)) * eclairement(vP);
        c *= mix(1.0, 0.45, sin(uPorte.y));
        gl_FragColor = vec4(grain(c + halos(vP)), 1.0);
      }
    `,
  })
  const pan = new THREE.Mesh(mur, matiereMur)
  pan.frustumCulled = false
  groupe.add(pan)

  const geometrie = geometrieChiffres(tier === "high" ? 6 : 4)
  const placer = /* glsl */ `
    attribute float bloc;
    uniform vec4 uBlocs[4];
    varying float vBloc;
    vec4 b;
    mat2 tour;
    vec2 placer() {
      b = uBlocs[int(bloc + 0.5)];
      float c = cos(b.z), s = sin(b.z);
      tour = mat2(c, s, -s, c);
      vBloc = bloc;
      return tour * position.xy + b.xy;
    }
  `
  const matiereChiffres = new THREE.ShaderMaterial({
    uniforms: { ...communs, uBlocs, uEncres: { value: heures.map((h) => h.chiffre) } },
    vertexShader: /* glsl */ `
      #define Z_MUR ${Z_MUR.toFixed(3)}
      uniform vec4 uPorte;
      varying vec2 vP;
      varying vec3 vN;
      ${BATTANTS}
      ${placer}
      void main() {
        vP = placer();
        vN = vec3(tour * normal.xy, normal.z);
        vec3 q = battre(vec3(vP, Z_MUR + position.z), vP.x < -0.03 ? -1.0 : 1.0);
        gl_Position = b.w > 0.5 ? projectionMatrix * viewMatrix * vec4(q, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uEncres[4];
      varying vec2 vP;
      varying vec3 vN;
      varying float vBloc;
      ${PLATEAU}
      void main() {
        vec3 c = uEncres[int(vBloc + 0.5)];
        c *= vN.z > 0.5 ? 1.0 : 0.68 + 0.3 * dot(vN.xy, vec2(-0.66, 0.75));
        c *= eclairement(vP) * mix(1.0, 0.45, sin(uPorte.y));
        gl_FragColor = vec4(grain(c + 0.45 * halos(vP)), 1.0);
      }
    `,
  })
  const lettres = new THREE.Mesh(geometrie, matiereChiffres)
  lettres.frustumCulled = false
  groupe.add(lettres)

  // Les mêmes chiffres, à plat dans une texture : c'est elle que le verre réfracte.
  const taille = tier === "high" ? 2048 : 1024
  const carte = new THREE.WebGLRenderTarget(taille, taille, {
    samples: 4,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
  })
  communs.uChiffres.value = carte.texture
  const uPaire = { value: new THREE.Vector2() }
  const matiereMasque = new THREE.ShaderMaterial({
    uniforms: { uBlocs, uPaire, uCadreChiffres: communs.uCadreChiffres },
    depthTest: false,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uCadreChiffres;
      ${placer}
      void main() {
        vec2 p = placer();
        gl_Position = b.w > 0.5 ? vec4(p / uCadreChiffres, 0.0, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec2 uPaire;
      varying float vBloc;
      void main() {
        gl_FragColor = vec4(1.0 - step(0.5, abs(vec2(vBloc) - uPaire)), 0.0, 1.0);
      }
    `,
  })
  const plat = new THREE.Mesh(geometrie, matiereMasque)
  plat.frustumCulled = false
  const sceneMasque = new THREE.Scene()
  sceneMasque.background = new THREE.Color(0, 0, 0)
  sceneMasque.add(plat)

  const lueur = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 44),
    new THREE.ShaderMaterial({
      uniforms: communs,
      vertexShader: /* glsl */ `
        varying vec3 vP;
        void main() {
          vP = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vP;
        ${PLATEAU}
        void main() { gl_FragColor = vec4(grain(vide(vP, vec3(0.0, 0.0, -1.0))), 1.0); }
      `,
    }),
  )
  lueur.position.z = -11
  groupe.add(lueur)

  return {
    groupe,
    uBlocs,
    uPaire,
    taille,
    /** Redessine la carte des chiffres (seulement quand ils ont bougé). */
    dessinerCarte(gl: THREE.WebGLRenderer, camera: THREE.Camera) {
      return rendreDansTexture(gl, sceneMasque, camera, carte)
    },
    montrerLueur(oui: boolean) {
      lueur.visible = oui
    },
    liberer() {
      mur.dispose()
      geometrie.dispose()
      matiereMur.dispose()
      matiereChiffres.dispose()
      matiereMasque.dispose()
      lueur.geometry.dispose()
      lueur.material.dispose()
      carte.dispose()
    },
  }
}
