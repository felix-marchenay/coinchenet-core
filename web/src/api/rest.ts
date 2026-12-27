import type {
  Joueur,
  Moi,
  Options,
  PageClassement,
  PageParties,
  PagePartiesJouees,
  PointElo,
  ProfilBot,
  Replay,
  ReglesServeur,
  ResumePartie,
  TableCreee,
  TypeTable,
} from './types'

export const urlApi = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

export function urlWebSocket(ticket: string): string {
  const base = urlApi || window.location.origin
  return base.replace(/^http/, 'ws') + '/ws?ticket=' + encodeURIComponent(ticket)
}

export function urlConnexionFournisseur(fournisseur: string, retour: string): string {
  return `${urlApi}/auth/${fournisseur}/connexion?retour=${encodeURIComponent(retour)}`
}

export class ErreurApi extends Error {
  readonly statut: number
  readonly code: string

  constructor(statut: number, code: string, message: string) {
    super(message)
    this.statut = statut
    this.code = code
  }
}

async function requete<T>(methode: string, chemin: string, corps?: unknown): Promise<T> {
  const init: RequestInit = { method: methode, credentials: 'include', headers: {} }
  if (corps !== undefined) {
    init.headers = { 'Content-Type': 'application/json' }
    init.body = JSON.stringify(corps)
  }
  let reponse: Response
  try {
    reponse = await fetch(urlApi + chemin, init)
  } catch {
    throw new ErreurApi(0, 'reseau', 'Serveur injoignable, vérifiez votre connexion.')
  }
  if (reponse.status === 204) {
    return undefined as T
  }
  const texte = await reponse.text()
  const json: unknown = texte ? JSON.parse(texte) : undefined
  if (!reponse.ok) {
    const erreur = (json as { erreur?: { code: string; message: string } } | undefined)?.erreur
    throw new ErreurApi(reponse.status, erreur?.code ?? 'inconnue', erreur?.message ?? `Erreur ${reponse.status}`)
  }
  return json as T
}

const requeteParams = (params: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams()
  for (const [cle, valeur] of Object.entries(params)) {
    if (valeur !== undefined && valeur !== '') q.set(cle, String(valeur))
  }
  const s = q.toString()
  return s ? '?' + s : ''
}

export const api = {
  version: () => requete<{ version: string }>('GET', '/version'),
  regles: () => requete<ReglesServeur>('GET', '/regles'),
  bots: () => requete<{ bots: ProfilBot[] }>('GET', '/bots'),
  fournisseurs: () => requete<{ fournisseurs: string[] }>('GET', '/auth/fournisseurs'),
  connexionDev: (pseudo: string) => requete<{ joueur: Joueur; token: string }>('POST', '/auth/dev', { pseudo }),
  deconnexion: () => requete<void>('POST', '/auth/deconnexion'),
  ticket: () => requete<{ ticket: string }>('POST', '/auth/ticket'),
  moi: () => requete<Moi>('GET', '/moi'),
  renommer: (pseudo: string) => requete<Joueur>('PATCH', '/moi', { pseudo }),
  chercherJoueur: (pseudo: string) => requete<Joueur>('GET', '/joueurs' + requeteParams({ pseudo })),
  joueur: (id: string) => requete<Joueur>('GET', `/joueurs/${id}`),
  partiesDuJoueur: (id: string, avant?: string, limite = 20) =>
    requete<PageParties>('GET', `/joueurs/${id}/parties` + requeteParams({ avant, limite })),
  evolutionElo: (id: string, limite = 200) =>
    requete<{ points: PointElo[] }>('GET', `/joueurs/${id}/elo` + requeteParams({ limite })),
  classement: (page: number, taille = 50) =>
    requete<PageClassement>('GET', '/classement' + requeteParams({ page, taille })),
  partiesJouees: (types?: TypeTable[], avant?: string, limite = 20) =>
    requete<PagePartiesJouees>('GET', '/parties' + requeteParams({ type: types?.join(','), avant, limite })),
  partie: (id: string) => requete<ResumePartie>('GET', `/parties/${id}`),
  replay: (id: string) => requete<Replay>('GET', `/parties/${id}/evenements`),
  creerTable: (options: Options) => requete<TableCreee>('POST', '/tables', options),
}
