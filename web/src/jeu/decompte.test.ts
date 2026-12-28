import { describe, expect, it } from 'vitest'
import type { Enchere, ResultatMene } from '../api/types'
import { lignesDecompte, toursEncheres } from './decompte'

const resultat = (r: Partial<ResultatMene>): ResultatMene => ({
  redistribuee: false,
  contrat: { valeur: 100, atout: 'coeur' },
  preneur: 1,
  multiplicateur: 1,
  plis_gagnes: [3, 5],
  points_faits: [60, 102],
  reussi: true,
  points: [60, 202],
  ...r,
})

describe('lignesDecompte', () => {
  it('contrat réussi, belote en défense', () => {
    expect(lignesDecompte(resultat({ belote: 0, points: [80, 202] }))).toEqual([
      { libelle: 'Points des plis', points: [60, 102] },
      { libelle: 'Contrat 100', points: [0, 100] },
      { libelle: 'Belote', points: [20, 0] },
    ])
  })

  it('contrat coinché et chuté, belote du preneur conservée', () => {
    expect(lignesDecompte(resultat({ reussi: false, multiplicateur: 2, belote: 1, points: [360, 20] }))).toEqual([
      { libelle: 'Prime de chute', points: [160, 0] },
      { libelle: 'Contrat 100 × 2', points: [200, 0] },
      { libelle: 'Belote', points: [0, 20] },
    ])
  })

  it('contrat coinché et réussi', () => {
    expect(lignesDecompte(resultat({ multiplicateur: 2, points: [0, 360] }))[0]).toEqual({
      libelle: 'Prime de coinche',
      points: [0, 160],
    })
  })

  it('décompte au contrat seul', () => {
    expect(lignesDecompte(resultat({ points: [0, 100] }))).toEqual([{ libelle: 'Contrat 100', points: [0, 100] }])
  })
})

describe('toursEncheres', () => {
  const siege = (e: Enchere | undefined) => e?.siege

  it('commence par le premier à parler et saute les joueurs qui ne parlent plus après une coinche', () => {
    const encheres: Enchere[] = [
      { siege: 2, action: 'passe' },
      { siege: 3, action: 'annonce', contrat: { valeur: 80, atout: 'pique' } },
      { siege: 0, action: 'coinche' },
      { siege: 1, action: 'passe' },
      { siege: 3, action: 'surcoinche' },
    ]
    expect(toursEncheres(encheres).map((t) => t.map(siege))).toEqual([
      [2, 3, 0, 1],
      [undefined, 3, undefined, undefined],
    ])
  })
})
