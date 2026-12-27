import type { Carte, Siege } from '../api/types'
import { suivant } from './sieges'

/**
 * Rejoue la distribution du serveur : 3-2-3 depuis le dessus du paquet (la fin du tableau),
 * en commençant par le joueur qui suit le donneur.
 */
export function distribuer(paquet: readonly Carte[], donneur: Siege): Carte[][] {
  const reste = [...paquet]
  const mains: Carte[][] = [[], [], [], []]
  for (const nb of [3, 2, 3]) {
    let s = suivant(donneur)
    for (let i = 0; i < 4; i++) {
      mains[s]!.push(...reste.splice(reste.length - nb, nb))
      s = suivant(s)
    }
  }
  return mains
}
