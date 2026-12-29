import { describe, expect, it } from 'vitest'
import type { EtatTable, MessagePartie } from '../api/types'
import { appliquerMessage, dernierPli, indexMessage, type EtatPartie } from './partie'

const T = 'table-1'

function etatInitial(): EtatPartie {
  const table: EtatTable = {
    table: T,
    seq: 1,
    type: 'privee',
    statut: 'en_cours',
    options: { regles: { objectif: 1000, decompte: 'faits-et-contrat', distribution: 'traditionnelle' }, delai_action: 30 },
    sieges: [0, 1, 2, 3].map((s) => ({ joueur: { id: `j${s}`, pseudo: `J${s}`, elo: 1200 }, bot: false, statut: 'connecte' as const })),
    moi: 0,
    jeu: { siege: 0, regles: { objectif: 1000, decompte: 'faits-et-contrat', distribution: 'traditionnelle' }, scores: [0, 0], historique: [], main: [], terminee: false, forfait: false },
  }
  return { table, chat: [] }
}

function appliquer(etat: EtatPartie | null, ...messages: MessagePartie[]) {
  return messages.reduce<EtatPartie | null>((e, m) => appliquerMessage(e, m), etat)
}

describe('appliquerMessage', () => {
  it('déroule une donne, des enchères et un pli', () => {
    const e = appliquer(
      etatInitial(),
      { type: 'partie.donne', data: { table: T, seq: 2, mene: 1, donneur: 3, main: ['R-coeur', 'D-coeur', 'A-pique', '7-trefle', '8-trefle', '9-trefle', '10-trefle', 'V-trefle'] } },
      { type: 'partie.tour', data: { table: T, seq: 2, siege: 0, phase: 'encheres', echeance: '2026-01-01T00:00:30Z', options_enchere: { passe: true, annonce_min: 80, coinche: false, surcoinche: false } } },
    )!
    expect(e.table.jeu?.mene?.options_enchere?.annonce_min).toBe(80)
    expect(e.table.echeance).toBe('2026-01-01T00:00:30Z')

    const apres = appliquer(
      e,
      { type: 'partie.enchere', data: { table: T, seq: 3, siege: 0, action: 'annonce', contrat: { atout: 'coeur', valeur: 80 } } },
      { type: 'partie.enchere', data: { table: T, seq: 4, siege: 1, action: 'coinche' } },
      { type: 'partie.enchere', data: { table: T, seq: 5, siege: 2, action: 'passe' } },
      { type: 'partie.enchere', data: { table: T, seq: 6, siege: 0, action: 'passe' } },
      { type: 'partie.contrat', data: { table: T, seq: 7, contrat: { atout: 'coeur', valeur: 80 }, preneur: 0, multiplicateur: 2 } },
      { type: 'partie.carte', data: { table: T, seq: 8, siege: 0, carte: 'R-coeur', belote: 'belote' } },
      { type: 'partie.carte', data: { table: T, seq: 9, siege: 1, carte: '7-coeur' } },
      { type: 'partie.carte', data: { table: T, seq: 10, siege: 2, carte: '8-coeur' } },
      { type: 'partie.carte', data: { table: T, seq: 11, siege: 3, carte: '9-coeur' } },
      { type: 'partie.pli', data: { table: T, seq: 12, pli: { entame: 0, cartes: [], gagnant: 3 }, points: 21 } },
    )!
    const mene = apres.table.jeu!.mene!
    expect(mene.phase).toBe('jeu')
    expect(mene.multiplicateur).toBe(2)
    expect(mene.preneur).toBe(0)
    expect(mene.belote).toBe(0)
    expect(mene.belote_jouees).toBe(1)
    expect(mene.nb_cartes).toEqual([7, 7, 7, 7])
    expect(apres.table.jeu!.main).not.toContain('R-coeur')
    expect(mene.plis).toHaveLength(1)
    expect(mene.pli_en_cours).toEqual({ entame: 3, cartes: [], gagnant: 0 })
    expect(mene.tour).toBe(3)
    expect(apres.table.seq).toBe(12)
    expect(dernierPli(mene)?.gagnant).toBe(3)
  })

  it('révèle ma propre belote dès que le contrat est fixé', () => {
    const e = appliquer(
      etatInitial(),
      { type: 'partie.donne', data: { table: T, seq: 2, mene: 1, donneur: 3, main: ['R-pique', 'D-pique', 'A-pique'] } },
      { type: 'partie.contrat', data: { table: T, seq: 3, contrat: { atout: 'pique', valeur: 90 }, preneur: 1, multiplicateur: 1 } },
    )!
    expect(e.table.jeu!.mene!.belote).toBe(0)
    expect(e.table.jeu!.mene!.belote_jouees).toBe(0)
  })

  it('ignore les doublons, les messages déjà dans l’instantané et ceux d’une autre table', () => {
    const e = etatInitial()
    e.table.seq = 10
    expect(appliquerMessage(e, { type: 'partie.chat', data: { table: T, seq: 10, siege: 1, pseudo: 'J1', texte: 'déjà vu' } })).toBe(e)
    expect(appliquerMessage(e, { type: 'partie.chat', data: { table: 'autre', seq: 11, siege: 1, pseudo: 'J1', texte: 'x' } })).toBe(e)
    const apres = appliquerMessage(e, { type: 'partie.chat', data: { table: T, seq: 11, siege: 1, pseudo: 'J1', message: 'gg' } })!
    expect(apres.chat).toEqual([{ siege: 1, pseudo: 'J1', message: 'gg', texte: undefined }])
  })

  it('accepte le chat du salon, qui n’a pas de numéro de séquence', () => {
    const e = etatInitial()
    e.table.statut = 'attente'
    const apres = appliquerMessage(e, { type: 'partie.chat', data: { table: T, siege: 2, pseudo: 'J2', texte: 'salut' } })!
    expect(apres.chat).toHaveLength(1)
  })

  it('n’offre les options d’enchère qu’au joueur dont c’est le tour', () => {
    const e = appliquer(
      etatInitial(),
      { type: 'partie.donne', data: { table: T, seq: 2, mene: 1, donneur: 0, main: [] } },
      { type: 'partie.tour', data: { table: T, seq: 2, siege: 1, phase: 'encheres' } },
    )!
    expect(e.table.jeu!.mene!.options_enchere).toBeUndefined()
    expect(e.table.jeu!.mene!.tour).toBe(1)
  })

  it('enregistre les redistributions et les fins de mène dans l’historique', () => {
    const e = appliquer(
      etatInitial(),
      { type: 'partie.donne', data: { table: T, seq: 2, mene: 1, donneur: 0, main: [] } },
      { type: 'partie.redistribution', data: { table: T, seq: 3, mene: 1 } },
      { type: 'partie.donne', data: { table: T, seq: 4, mene: 2, donneur: 1, main: [] } },
      {
        type: 'partie.mene',
        data: {
          table: T,
          seq: 5,
          mene: 2,
          scores: [182, 0],
          resultat: { redistribuee: false, contrat: { atout: 'pique', valeur: 80 }, preneur: 0, multiplicateur: 1, plis_gagnes: [6, 2], points_faits: [102, 60], reussi: true, points: [182, 60] },
        },
      },
    )!
    expect(e.table.jeu!.historique.map((r) => r.redistribuee)).toEqual([true, false])
    expect(e.table.jeu!.scores).toEqual([182, 0])
    expect(e.table.jeu!.mene!.phase).toBe('terminee')
  })

  it('termine la partie et garde le chat quand un nouvel instantané de la même table arrive', () => {
    const e = appliquer(
      etatInitial(),
      { type: 'partie.chat', data: { table: T, seq: 2, siege: 1, pseudo: 'J1', texte: 'bonne partie' } },
      { type: 'partie.terminee', data: { table: T, seq: 3, gagnante: 1, cause: 'forfait', scores: [100, 300] } },
    )!
    expect(e.table.statut).toBe('terminee')
    expect(e.table.fin?.gagnante).toBe(1)
    expect(e.table.jeu!.forfait).toBe(true)

    const instantane = { ...e.table, seq: 3 }
    expect(appliquerMessage(e, { type: 'partie.etat', data: instantane })!.chat).toHaveLength(1)
    expect(appliquerMessage(e, { type: 'partie.etat', data: { ...instantane, chat: [] } })!.chat).toHaveLength(0)
    expect(appliquerMessage(e, { type: 'partie.etat', data: { ...instantane, table: 'autre' } })!.chat).toHaveLength(0)
  })

  it('met à jour le statut d’un siège', () => {
    const e = appliquerMessage(etatInitial(), {
      type: 'partie.statut',
      data: { table: T, seq: 1, siege: 2, statut: 'deconnecte', retour_avant: '2026-01-01T00:03:00Z' },
    })!
    expect(e.table.sieges[2]).toMatchObject({ statut: 'deconnecte', retour_avant: '2026-01-01T00:03:00Z' })
  })
})

describe('indexMessage', () => {
  it('retrouve le dernier message lu après un nouvel instantané', () => {
    const chat = [
      { siege: 0 as const, pseudo: 'J0', texte: 'salut' },
      { siege: 1 as const, pseudo: 'J1', message: 'gg' },
    ]
    const recu = [...chat.map((m) => ({ ...m })), { siege: 1 as const, pseudo: 'J1', texte: 'arrivé pendant la coupure' }]
    expect(indexMessage(recu, chat[1])).toBe(1)
    expect(indexMessage(recu, { siege: 2, pseudo: 'J2', texte: 'tronqué' })).toBe(-1)
    expect(indexMessage(recu, undefined)).toBe(-1)
  })
})
