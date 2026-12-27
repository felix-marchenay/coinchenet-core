import { describe, expect, it } from 'vitest'
import type { Carte } from '../api/types'
import { COULEURS, VALEURS } from './cartes'
import { distribuer } from './distribution'

const paquet: Carte[] = COULEURS.flatMap((c) => VALEURS.map((v) => `${v}-${c}` as Carte))

describe('distribuer', () => {
  it('distribue 3-2-3 depuis la fin du paquet en commençant après le donneur', () => {
    const mains = distribuer(paquet, 3)
    // Le siège 0 suit le donneur 3 : il reçoit les 3 dernières cartes, puis 2, puis 3.
    const indices = (...i: number[]) => i.map((n) => paquet[n])
    expect(mains[0]).toEqual(indices(29, 30, 31, 18, 19, 9, 10, 11))
    expect(mains[1]).toEqual(indices(26, 27, 28, 16, 17, 6, 7, 8))
    expect(mains[3]).toEqual(indices(20, 21, 22, 12, 13, 0, 1, 2))
  })

  it('donne 8 cartes à chacun sans perte ni doublon', () => {
    const mains = distribuer(paquet, 1)
    expect(mains.map((m) => m.length)).toEqual([8, 8, 8, 8])
    expect(new Set(mains.flat())).toEqual(new Set(paquet))
  })
})
