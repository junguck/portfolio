import * as THREE from "three"
import { braise, heures } from "./couleurs"

export type Tier = "high" | "low"

/** Uniformes partagés par tous les nuanceurs du monde (mêmes objets, une seule mise à jour). */
export function creerCommuns() {
  const c = () => ({ value: new THREE.Color() })
  return {
    uTemps: { value: 0 },
    uCentreA: c(),
    uBordA: c(),
    uCentreB: c(),
    uBordB: c(),
    uChiffreA: c(),
    uChiffreB: c(),
    uPieceHaut: c(),
    uPieceBas: c(),
    uBalai: { value: new THREE.Vector4() },
    uFoyer: { value: new THREE.Vector2(-0.15, 0.55) },
    uChiffres: { value: null as THREE.Texture | null },
    uCadreChiffres: { value: 3.3 },
    uCaustique: { value: null as THREE.Texture | null },
    uCadreCaustique: { value: new THREE.Vector3(0, 0, 2.3) },
    uOmbre: { value: new THREE.Vector4(0, 0, 1, 0) },
    uCle: { value: new THREE.Vector3(0.42, 0.42, 0) },
    uEclat: { value: new THREE.Vector4(0, 1, 0, 0) },
    uPorte: { value: new THREE.Vector4(0, 0, 4, 0) },
    uBraiseCoeur: { value: braise.coeur },
    uBraiseClair: { value: braise.clair },
    uBraiseVif: { value: braise.vif },
    uBraiseSombre: { value: braise.sombre },
    /** Flacon */
    uNiveau: { value: new THREE.Vector3(0.1, 0, 0) },
    uOndes: { value: new THREE.Vector4() },
    uLiquide: { value: heures[0].liquide.clone() },
    uDiffus: { value: heures[0].diffus.clone() },
    uVerre: { value: new THREE.Color(0.16, 0.12, 0.13) },
    /** Taille d'un pixel sur le mur, et niveau de détail correspondant dans la carte des chiffres */
    uPixel: { value: new THREE.Vector2(0.005, 0) },
  }
}

export type Communs = ReturnType<typeof creerCommuns>

/** Direction de la lumière principale : d'en haut à gauche, vers le mur. */
export const SOLEIL = new THREE.Vector3(0.5, -0.56, -1).normalize()
