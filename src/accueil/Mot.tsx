import { useEffect, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { GLYPHS, layoutWord } from "../ui/glyphs"
import { formes, lettre } from "../ui/volumes"
import { creerHalo } from "../passage/partage"
import type { Ref } from "../worlds/types"

type Props = {
  texte: string
  /** Hauteur d'une unité de lettre (1 = 100 unités de dessin) */
  echelle: number
  position: [number, number, number]
  /** 0 : portes ouvertes ; 1 : mot fermé, donc lisible */
  fermeture: Ref<number>
  /** Pointeur dans le plan du mur, coordonnées de la scène */
  curseur: Ref<THREE.Vector3>
  materiau: THREE.Material
  lumiere: THREE.Material
  halo?: number
  rang?: number
}

const lisse = THREE.MathUtils.smoothstep

/** Un mot dont chaque lettre est une porte : elle pivote sur son bord gauche et laisse passer la lumière. */
export default function Mot({ texte, echelle, position, fermeture, curseur, materiau, lumiere, halo = 1, rang = 0 }: Props) {
  const pivots = useRef<(THREE.Group | null)[]>([])
  const { lettres, etats } = useMemo(() => {
    const lettres = layoutWord(texte).letters.map((l) => ({
      x: l.x * 0.01,
      l: l.w * 0.01,
      volume: lettre(l.char, { profondeur: 0.95, biseau: 0.05, finesse: 14 }),
      trou: new THREE.ShapeGeometry(formes(GLYPHS[l.char].d, 14)),
      halo: creerHalo(),
    }))
    return { lettres, etats: lettres.map(() => ({ angle: -1.9, vitesse: 0 })) }
  }, [texte])
  useEffect(
    () => () =>
      lettres.forEach((l) => {
        l.volume.dispose()
        l.trou.dispose()
        l.halo.dispose()
      }),
    [lettres],
  )

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.033)
    const n = lettres.length
    for (let i = 0; i < n; i++) {
      const l = lettres[i]
      const e = etats[i]
      const debut = Math.min(0.55, (i + rang) * 0.055)
      const ferme = lisse(fermeture.current, debut, debut + 0.45)
      const dx = (curseur.current.x - (position[0] + (l.x + l.l / 2) * echelle)) / echelle
      const dy = (curseur.current.y - (position[1] + 2.3 * echelle)) / echelle
      const proche = Math.max(0, 1 - Math.hypot(dx / 3.4, dy / 4.4))
      const but = -(1 - ferme) * 1.9 - proche * proche * 1.25
      // Ressort lourd, avec un petit rebond contre le mur
      e.vitesse += ((but - e.angle) * 70 - e.vitesse * 11) * dt
      e.angle += e.vitesse * dt
      if (e.angle > 0) {
        e.angle = 0
        e.vitesse *= -0.28
      }
      const pivot = pivots.current[i]
      if (pivot) pivot.rotation.y = e.angle
      l.halo.uniforms.force.value = Math.min(1, -e.angle) * 0.9 * halo
    }
  })

  return (
    <group position={position} scale={echelle}>
      {lettres.map((l, i) => (
        <group key={i} position-x={l.x}>
          <mesh geometry={l.trou} material={lumiere} position-z={0.03} />
          <mesh material={l.halo} position={[l.l / 2, 2.3, 0.05]} scale={[8, 9, 1]}>
            <planeGeometry />
          </mesh>
          <group
            ref={(g) => {
              pivots.current[i] = g
            }}
          >
            <mesh geometry={l.volume} material={materiau} position-z={0.5} castShadow />
          </group>
        </group>
      ))}
    </group>
  )
}
