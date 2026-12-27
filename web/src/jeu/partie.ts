import type { EtatTable, MessageChat, MessagePartie, ResultatMene, Vue, VueMene } from '../api/types'
import { aBelote } from './cartes'
import { equipeDe, suivant } from './sieges'

export interface EtatPartie {
  table: EtatTable
  chat: MessageChat[]
}

const CHAT_MAX = 200

// Ces messages correspondent à un événement du journal : leur seq est unique et croissant.
const evenementsJournal = new Set<MessagePartie['type']>([
  'partie.donne',
  'partie.enchere',
  'partie.contrat',
  'partie.redistribution',
  'partie.carte',
  'partie.pli',
  'partie.mene',
  'partie.chat',
  'partie.terminee',
])

function nouvelleMene(numero: number, donneur: number): VueMene {
  const premier = suivant(donneur)
  return {
    numero,
    donneur,
    phase: 'encheres',
    tour: premier,
    encheres: [],
    multiplicateur: 1,
    pli_en_cours: { entame: premier, cartes: [], gagnant: 0 },
    plis: [],
    nb_cartes: [8, 8, 8, 8],
    belote_jouees: 0,
  }
}

const resultatRedistribution = (): ResultatMene => ({
  redistribuee: true,
  preneur: 0,
  multiplicateur: 0,
  plis_gagnes: [0, 0],
  points_faits: [0, 0],
  reussi: false,
  points: [0, 0],
})

function oublierActionsEnAttente(table: EtatTable, mene: VueMene) {
  delete mene.cartes_jouables
  delete mene.options_enchere
  delete table.echeance
}

/**
 * Applique un message de partie à l'état de la table. Les messages d'une autre table,
 * ou déjà inclus dans l'instantané (seq inférieur ou égal), sont ignorés.
 */
export function appliquerMessage(etat: EtatPartie | null, m: MessagePartie): EtatPartie | null {
  if (m.type === 'partie.etat') {
    const memeTable = etat?.table.table === m.data.table
    return { table: m.data, chat: m.data.chat ?? (memeTable ? etat.chat : []) }
  }
  if (m.type === 'partie.commencee' || !etat || m.data.table !== etat.table.table) {
    return etat
  }

  const seq = 'seq' in m.data ? m.data.seq : undefined
  if (evenementsJournal.has(m.type) && seq !== undefined) {
    if (seq <= etat.table.seq) return etat
  }

  const table = structuredClone(etat.table)
  let chat = etat.chat
  if (evenementsJournal.has(m.type) && seq !== undefined) table.seq = seq

  const jeu: Vue | undefined = table.jeu
  const mene = jeu?.mene
  const moi = table.moi

  switch (m.type) {
    case 'partie.chat':
      chat = [...chat, { siege: m.data.siege, pseudo: m.data.pseudo, texte: m.data.texte, message: m.data.message }]
      if (chat.length > CHAT_MAX) chat = chat.slice(-CHAT_MAX)
      break

    case 'partie.statut': {
      const s = table.sieges[m.data.siege]
      if (s) {
        s.statut = m.data.statut
        if (m.data.retour_avant) s.retour_avant = m.data.retour_avant
        else delete s.retour_avant
      }
      break
    }

    case 'partie.donne':
      if (!jeu) break
      jeu.main = m.data.main
      jeu.mene = nouvelleMene(m.data.mene, m.data.donneur)
      break

    case 'partie.tour':
      if (!mene) break
      mene.tour = m.data.siege
      mene.phase = m.data.phase
      if (m.data.siege === moi && m.data.cartes_jouables) mene.cartes_jouables = m.data.cartes_jouables
      else delete mene.cartes_jouables
      if (m.data.siege === moi && m.data.options_enchere) mene.options_enchere = m.data.options_enchere
      else delete mene.options_enchere
      if (m.data.echeance) table.echeance = m.data.echeance
      else delete table.echeance
      break

    case 'partie.enchere':
      if (!mene) break
      mene.encheres.push({ siege: m.data.siege, action: m.data.action, contrat: m.data.contrat })
      if (m.data.action === 'annonce' && m.data.contrat) {
        mene.contrat = m.data.contrat
        mene.preneur = m.data.siege
      } else if (m.data.action === 'coinche') {
        mene.multiplicateur = 2
      } else if (m.data.action === 'surcoinche') {
        mene.multiplicateur = 4
      }
      oublierActionsEnAttente(table, mene)
      break

    case 'partie.contrat':
      if (!mene || !jeu) break
      mene.contrat = m.data.contrat
      mene.preneur = m.data.preneur
      mene.multiplicateur = m.data.multiplicateur
      mene.phase = 'jeu'
      mene.tour = suivant(mene.donneur)
      mene.pli_en_cours = { entame: mene.tour, cartes: [], gagnant: 0 }
      if (moi !== undefined && aBelote(jeu.main, m.data.contrat.atout)) mene.belote = moi
      oublierActionsEnAttente(table, mene)
      break

    case 'partie.redistribution':
      if (!mene || !jeu) break
      mene.phase = 'terminee'
      mene.resultat = resultatRedistribution()
      jeu.historique.push(mene.resultat)
      oublierActionsEnAttente(table, mene)
      break

    case 'partie.carte':
      if (!mene || !jeu) break
      mene.pli_en_cours.cartes.push({ siege: m.data.siege, carte: m.data.carte })
      mene.nb_cartes[m.data.siege] = Math.max(0, (mene.nb_cartes[m.data.siege] ?? 0) - 1)
      if (m.data.siege === moi) jeu.main = jeu.main.filter((c) => c !== m.data.carte)
      if (m.data.belote) {
        mene.belote = m.data.siege
        mene.belote_jouees += 1
      }
      mene.tour = suivant(m.data.siege)
      oublierActionsEnAttente(table, mene)
      break

    case 'partie.pli':
      if (!mene) break
      mene.plis.push(m.data.pli)
      mene.pli_en_cours = { entame: m.data.pli.gagnant, cartes: [], gagnant: 0 }
      mene.tour = m.data.pli.gagnant
      break

    case 'partie.mene':
      if (!jeu) break
      jeu.scores = m.data.scores
      jeu.historique.push(m.data.resultat)
      if (mene) {
        mene.resultat = m.data.resultat
        mene.phase = 'terminee'
        oublierActionsEnAttente(table, mene)
      }
      break

    case 'partie.terminee':
      table.statut = 'terminee'
      table.fin = { gagnante: m.data.gagnante, cause: m.data.cause, scores: m.data.scores, elo: m.data.elo }
      delete table.echeance
      if (jeu) {
        jeu.terminee = true
        jeu.gagnante = m.data.gagnante
        jeu.forfait = m.data.cause === 'forfait'
        jeu.scores = m.data.scores
        if (mene) oublierActionsEnAttente(table, mene)
      }
      break
  }

  return { table, chat }
}

/** Le dernier pli complet de la mène en cours, s'il n'a pas encore été remplacé par une nouvelle entame. */
export function dernierPli(mene: VueMene | undefined) {
  if (!mene || mene.plis.length === 0 || mene.pli_en_cours.cartes.length > 0) return undefined
  return mene.plis[mene.plis.length - 1]
}

/** Points d'une mène pour mon équipe et pour l'adversaire. */
export function pointsRelatifs(points: [number, number], moi: number): { nous: number; eux: number } {
  const e = equipeDe(moi)
  return { nous: points[e], eux: points[1 - e] ?? 0 }
}

/** Position d'un message, même si un nouvel instantané a remplacé les objets du chat par des copies. */
export function indexMessage(chat: MessageChat[], message: MessageChat | undefined): number {
  if (!message) return -1
  const index = chat.lastIndexOf(message)
  if (index >= 0) return index
  return chat.findLastIndex(
    (m) => m.siege === message.siege && m.pseudo === message.pseudo && m.texte === message.texte && m.message === message.message,
  )
}
