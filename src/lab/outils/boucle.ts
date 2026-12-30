export type Boucle = { demarrer(): void; arreter(): void; readonly active: boolean }

/** Boucle d'animation qui s'arrête vraiment quand on la suspend. `dt` est plafonné : pas de saut au retour. */
export function creerBoucle(image: (dt: number, temps: number) => void): Boucle {
  let id = 0
  let avant = 0
  let temps = 0
  const tour = (maintenant: number) => {
    id = requestAnimationFrame(tour)
    const dt = Math.min(Math.max((maintenant - avant) / 1000, 0), 0.05)
    avant = maintenant
    temps += dt
    image(dt, temps)
  }
  return {
    demarrer() {
      if (id) return
      avant = performance.now()
      id = requestAnimationFrame(tour)
    },
    arreter() {
      cancelAnimationFrame(id)
      id = 0
    },
    get active() {
      return id !== 0
    },
  }
}

/** Baisse la densité de pixels si la machine peine, sans jamais remonter (pas d'effet de pompe). */
export function creerDensite(depart: number, mini: number, appliquer: (densite: number) => void) {
  let densite = depart
  let somme = 0
  let images = 0
  return {
    get valeur() {
      return densite
    },
    mesurer(dt: number) {
      somme += dt
      if (++images < 45) return
      const moyenne = somme / images
      somme = images = 0
      if (moyenne > 1 / 52 && densite > mini) {
        densite = Math.max(mini, densite * 0.8)
        appliquer(densite)
      }
    },
  }
}
