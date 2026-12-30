import * as THREE from "three"
import { BOUTIQUE, COEUR, FOOT, PLACE, SCENE } from "./plan"

const teinte = (hex: string, gain: number, blanc = 0) => {
  const c = new THREE.Color(hex).lerp(new THREE.Color("#FFFFFF"), blanc)
  return new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(gain)
}

/** Les réglages partagés par tous les nuanceurs. Zones : football, rencontres, talents, services, partenaires. */
export function creerUniformes() {
  return {
    uTemps: { value: 0 },
    uCrepuscule: { value: 1 },
    uFenetres: { value: 0.4 },
    uBrume: { value: 0.01 },
    uBord: { value: 0 },
    uLueur: { value: 0 },
    uOuverture: { value: 0 },
    uPorte: { value: new THREE.Vector3(0, 1.2, -21) },
    uZones: {
      value: [
        new THREE.Vector4(FOOT.x, 2.3, FOOT.z, 3.3),
        new THREE.Vector4(COEUR.x, 0.7, COEUR.z + 0.5, 2.3),
        new THREE.Vector4(SCENE.x, 1.0, SCENE.z - 0.7, 1.7),
        new THREE.Vector4(PLACE.x, 1.1, PLACE.z, 2.4),
        new THREE.Vector4(BOUTIQUE.x, 0.55, BOUTIQUE.z + 0.35, 1.0),
      ],
    },
    uTeintes: {
      value: [teinte("#1DB954", 0.75, 0.12), teinte("#FF7BB3", 0.95), teinte("#FFC7DE", 1.7), teinte("#7FD7FF", 0.6), teinte("#FFE3C4", 1.5)],
    },
    uForces: { value: [0, 0, 0, 0, 0] },
    uMats: { value: new THREE.Vector4() },
    uCoeur: { value: new THREE.Vector2() },
    uCuisson: { value: null as THREE.Texture | null },
    uChemins: { value: null as THREE.Texture | null },
    uBarre: { value: null as THREE.Texture | null },
    uInterface: { value: 0 },
    uRangs: { value: 0 },
    uPas: { value: 0 },
    uEcart: { value: 0.62 },
    uPixel: { value: 0.001 },
    uPassage: { value: 0 },
    uForceArcs: { value: 0 },
    uRideau: { value: 0 },
    uStore: { value: 0 },
    uVol: { value: 0 },
    uVoile: { value: 0 },
    uBas: { value: 0 },
  }
}

export type Uniformes = ReturnType<typeof creerUniformes>
