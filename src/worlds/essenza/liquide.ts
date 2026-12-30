/**
 * Ballottement du liquide : trois modes propres, chacun un oscillateur amorti.
 * Le premier incline la surface, les deux autres la plissent.
 */
type Mode = { x: number; v: number; w: number; z: number }

const pas = (m: Mode, force: number, dt: number) => {
  m.v += (-m.w * m.w * m.x - 2 * m.z * m.w * m.v + force) * dt
  m.x += m.v * dt
}

export function creerLiquide() {
  const pente: Mode = { x: 0, v: 0, w: 7.4, z: 0.075 }
  const profondeur: Mode = { x: 0, v: 0, w: 9.5, z: 0.12 }
  const creux: Mode = { x: 0, v: 0, w: 11.6, z: 0.07 }
  const cran: Mode = { x: 0, v: 0, w: 15.2, z: 0.08 }
  let agitation = 0

  return {
    pente,
    profondeur,
    creux,
    cran,
    get agitation() {
      return agitation
    },
    /**
     * `lateral` et `frontal` : accélérations subies par le flacon ; `roulis` : vitesse de rotation ;
     * `secousse` : à-coup vertical.
     */
    avancer(delta: number, lateral: number, frontal: number, roulis: number, secousse: number) {
      const n = Math.max(1, Math.ceil(delta / 0.008))
      const dt = delta / n
      for (let i = 0; i < n; i++) {
        pas(pente, lateral * 14 + roulis * 9, dt)
        pas(profondeur, frontal * 14, dt)
        pas(creux, secousse * 10 + Math.abs(roulis) * 2.2, dt)
        pas(cran, roulis * 5 - lateral * 7, dt)
      }
      pente.x = Math.max(-0.42, Math.min(0.42, pente.x))
      profondeur.x = Math.max(-0.5, Math.min(0.5, profondeur.x))
      creux.x = Math.max(-0.07, Math.min(0.07, creux.x))
      cran.x = Math.max(-0.05, Math.min(0.05, cran.x))
      const cible = Math.min(1, Math.abs(pente.v) * 0.35 + Math.abs(creux.v) * 1.2 + Math.abs(cran.v) * 1.2)
      agitation += (cible - agitation) * (1 - Math.exp(-(cible > agitation ? 6 : 1.4) * delta))
    },
  }
}
