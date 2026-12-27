import { describe, expect, it } from 'vitest'
import type { Carte } from '../api/types'
import { aBelote, libelleCarte, lireCarte, rang, trierMain } from './cartes'

describe('cartes', () => {
  it('lit la notation du serveur, dix compris', () => {
    expect(lireCarte('10-pique')).toEqual({ valeur: '10', couleur: 'pique' })
    expect(lireCarte('V-coeur')).toEqual({ valeur: 'V', couleur: 'coeur' })
    expect(libelleCarte('D-trefle')).toBe('D♣')
  })

  it('classe le valet et le neuf en tête à l’atout seulement', () => {
    expect(rang('V-pique', 'pique')).toBeGreaterThan(rang('9-pique', 'pique'))
    expect(rang('9-pique', 'pique')).toBeGreaterThan(rang('A-pique', 'pique'))
    expect(rang('A-pique', 'coeur')).toBeGreaterThan(rang('10-pique', 'coeur'))
    expect(rang('10-pique', 'coeur')).toBeGreaterThan(rang('R-pique', 'coeur'))
    expect(rang('V-coeur', 'tout-atout')).toBeGreaterThan(rang('A-coeur', 'tout-atout'))
    expect(rang('V-coeur', 'sans-atout')).toBeLessThan(rang('D-coeur', 'sans-atout'))
  })

  it('trie la main : atout en tête, couleurs alternées, plus fortes d’abord', () => {
    const main: Carte[] = ['7-pique', 'A-coeur', '9-carreau', 'V-carreau', 'R-trefle', '10-coeur', 'A-carreau', '8-pique']
    expect(trierMain(main, 'carreau')).toEqual([
      'V-carreau',
      '9-carreau',
      'A-carreau',
      '8-pique',
      '7-pique',
      'A-coeur',
      '10-coeur',
      'R-trefle',
    ])
    expect(trierMain(main)).toEqual([
      '8-pique',
      '7-pique',
      'A-coeur',
      '10-coeur',
      'R-trefle',
      'A-carreau',
      'V-carreau',
      '9-carreau',
    ])
  })

  it('détecte la belote pour un contrat à la couleur seulement', () => {
    const main: Carte[] = ['R-coeur', 'D-coeur', '7-pique']
    expect(aBelote(main, 'coeur')).toBe(true)
    expect(aBelote(main, 'pique')).toBe(false)
    expect(aBelote(main, 'tout-atout')).toBe(false)
  })
})
