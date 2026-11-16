import type { Atout, Contrat, Decompte, Distribution, Enchere, Equipe, MessageChat, StatutSiege, TypeTable } from '../api/types'
import { SYMBOLES, estCouleur } from './cartes'

export const NOMS_ATOUTS: Record<Atout, string> = {
  coeur: 'Cœur',
  carreau: 'Carreau',
  trefle: 'Trèfle',
  pique: 'Pique',
  'sans-atout': 'Sans-atout',
  'tout-atout': 'Tout-atout',
}

export const ATOUTS: readonly Atout[] = ['coeur', 'carreau', 'trefle', 'pique', 'sans-atout', 'tout-atout']

export function symboleAtout(atout: Atout): string {
  if (estCouleur(atout)) return SYMBOLES[atout]
  return atout === 'sans-atout' ? 'SA' : 'TA'
}

export const CAPOT = 250
export const GENERALE = 500
export const VALEURS_ANNONCE: readonly number[] = [80, 90, 100, 110, 120, 130, 140, 150, 160, CAPOT, GENERALE]

export function libelleValeur(valeur: number): string {
  if (valeur === CAPOT) return 'Capot'
  if (valeur === GENERALE) return 'Générale'
  return String(valeur)
}

export function libelleContrat(c: Contrat, multiplicateur = 1): string {
  const base = `${libelleValeur(c.valeur)} ${symboleAtout(c.atout)}`
  if (multiplicateur === 4) return base + ' surcoinché'
  if (multiplicateur === 2) return base + ' coinché'
  return base
}

export function libelleEnchere(e: Pick<Enchere, 'action' | 'contrat'>): string {
  switch (e.action) {
    case 'passe':
      return 'Passe'
    case 'coinche':
      return 'Coinche !'
    case 'surcoinche':
      return 'Surcoinche !'
    case 'annonce':
      return e.contrat ? libelleContrat(e.contrat) : 'Annonce'
  }
}

export const MESSAGES_PREDEFINIS: Record<string, string> = {
  bonne_chance: 'Bonne chance !',
  bien_joue: 'Bien joué !',
  merci: 'Merci !',
  desole: 'Désolé…',
  oups: 'Oups !',
  gg: 'GG',
}

export const texteChat = (m: Pick<MessageChat, 'texte' | 'message'>) =>
  m.texte ?? (m.message ? (MESSAGES_PREDEFINIS[m.message] ?? m.message) : '')

export const STATUTS_SIEGE: Record<StatutSiege, string> = {
  connecte: 'Connecté',
  deconnecte: 'Déconnecté',
  absent: 'Absent',
  bot: 'Bot',
  abandon: 'A abandonné',
}

export const DECOMPTES: Record<Decompte, string> = {
  'faits-et-contrat': 'Points faits + contrat',
  'contrat-seul': 'Contrat seul',
}

export const DISTRIBUTIONS: Record<Distribution, string> = {
  traditionnelle: 'Traditionnelle (on coupe)',
  aleatoire: 'Aléatoire (mélange complet)',
}

export const libelleDelai = (s: number) => (s === 0 ? 'Sans limite' : `${s} s par action`)

export const TYPES_TABLE: Record<TypeTable, string> = {
  classee: 'Classée',
  privee: 'Privée',
  avec_bots: 'Avec bots',
}

export const nomEquipe = (e: Equipe) => (e === 0 ? 'Équipe A' : 'Équipe B')

export const RAISONS_FERMETURE: Record<string, string> = {
  expiree: 'La table a expiré faute d’avoir été lancée.',
  abandonnee: 'La table a été fermée : il n’y reste plus personne.',
  quittee: 'Vous avez quitté la table.',
  arret_serveur: 'La table a été fermée suite à un redémarrage du serveur.',
  exclu: 'Le créateur de la table vous en a exclu.',
}

export const RAISONS_SORTIE_FILE: Record<string, string> = {
  demande: 'Vous avez quitté la file.',
  deconnexion: 'Vous avez quitté la file (déconnexion).',
  partenaire: 'Votre partenaire a quitté la file.',
}

export const RAISONS_ANNULATION: Record<string, string> = {
  refus: 'Un joueur a refusé la partie.',
  delai: 'Un joueur n’a pas accepté à temps.',
  erreur: 'La table n’a pas pu être créée.',
}

export const ERREURS_CONNEXION: Record<string, string> = {
  refusee: 'Connexion annulée.',
  expiree: 'La connexion a expiré, recommencez.',
  identification: 'Le fournisseur n’a pas pu vous identifier.',
  indisponible: 'Connexion momentanément impossible, réessayez plus tard.',
}

export const NOMS_FOURNISSEURS: Record<string, string> = {
  google: 'Google',
  discord: 'Discord',
  dev: 'Pseudo (développement)',
}

/** Message d'erreur du serveur, déjà en français, avec une majuscule. */
export function messageErreur(message: string): string {
  return message ? message.charAt(0).toUpperCase() + message.slice(1) : 'Erreur inconnue'
}
