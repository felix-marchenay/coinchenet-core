import type { Equipe, Siege } from '../api/types'

export const SIEGES: readonly Siege[] = [0, 1, 2, 3]

export const equipeDe = (s: Siege): Equipe => (s % 2) as Equipe
export const suivant = (s: Siege): Siege => (s + 1) % 4
export const partenaire = (s: Siege): Siege => (s + 2) % 4
export const siegesEquipe = (e: Equipe): [Siege, Siege] => [e, e + 2]

export type Position = 'bas' | 'droite' | 'haut' | 'gauche'
const positions: readonly Position[] = ['bas', 'droite', 'haut', 'gauche']

/** Le jeu tourne dans le sens antihoraire : vu d'en haut, le joueur suivant est à droite. */
export function position(siege: Siege, moi: Siege): Position {
  return positions[(siege - moi + 4) % 4] ?? 'bas'
}
