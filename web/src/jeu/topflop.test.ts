import { describe, expect, it } from 'vitest'
import type { PartieJouee, Scores } from '../api/types'
import { classer, retardComble } from './topflop'

function partie(id: string, menes: Scores[], autres: Partial<PartieJouee> = {}): PartieJouee {
  const scores = menes.at(-1) ?? [0, 0]
  return {
    id,
    type: 'classee',
    statut: 'terminee',
    cause: 'score',
    equipe_gagnante: scores[0] >= scores[1] ? 0 : 1,
    scores,
    options: { regles: { objectif: 1000, decompte: 'faits-et-contrat', distribution: 'aleatoire' }, delai_action: 30 },
    debut: '2026-11-16T10:00:00Z',
    participants: [],
    menes,
    ...autres,
  }
}

const ids = (exploits: { partie: PartieJouee }[]) => exploits.map((e) => e.partie.id)

describe('retardComble', () => {
  it('mesure le plus gros retard des vainqueurs au fil des mènes', () => {
    expect(retardComble(partie('a', [[0, 160], [80, 500], [1010, 500]]))).toBe(420)
    expect(retardComble(partie('b', [[200, 0], [200, 160], [200, 1050]]))).toBe(200)
  })

  it('vaut 0 quand les vainqueurs ont toujours mené', () => {
    expect(retardComble(partie('a', [[160, 0], [1020, 300]]))).toBe(0)
  })
})

describe('classer', () => {
  const carton = partie('carton', [[500, 0], [1100, 0]])
  const serree = partie('serree', [[500, 480], [1010, 1000]])
  const moyenne = partie('moyenne', [[0, 300], [600, 300], [1000, 700]])
  const forfait = partie('forfait', [[0, 1600]], { cause: 'forfait' })
  const parties = [moyenne, serree, forfait, carton]

  it('trie selon la catégorie, forfaits exclus', () => {
    expect(ids(classer(parties, 'carton'))).toEqual(['carton', 'moyenne', 'serree'])
    expect(ids(classer(parties, 'serree'))).toEqual(['serree', 'moyenne', 'carton'])
    expect(classer(parties, 'carton', 1)[0]?.valeur).toBe(1100)
  })

  it('ne retient en remontada que les vainqueurs qui ont été menés', () => {
    expect(ids(classer(parties, 'remontada'))).toEqual(['moyenne'])
  })

  it('départage les égalités au profit de la plus récente, en tête de liste', () => {
    const recente = partie('recente', [[1000, 0]])
    const ancienne = partie('ancienne', [[0, 1000]])
    expect(ids(classer([recente, ancienne], 'carton'))).toEqual(['recente', 'ancienne'])
    expect(ids(classer([recente, ancienne], 'eclair', 1))).toEqual(['recente'])
  })
})
