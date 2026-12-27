import { describe, expect, it } from 'vitest'
import { position } from './sieges'

describe('position', () => {
  it('place le joueur suivant à gauche : le jeu tourne dans le sens horaire', () => {
    expect([0, 1, 2, 3].map((s) => position(s, 0))).toEqual(['bas', 'gauche', 'haut', 'droite'])
    expect([0, 1, 2, 3].map((s) => position(s, 2))).toEqual(['haut', 'droite', 'bas', 'gauche'])
  })
})
