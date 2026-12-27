import { create } from 'zustand'
import { api, ErreurApi } from '../api/rest'
import type {
  CommandesClient,
  JoueurTable,
  MessagePartie,
  MessageServeur,
  Moi,
  MsgFileTrouvee,
  MsgInvitationDuo,
  ProfilBot,
  ReglesServeur,
} from '../api/types'
import { ClientWS, type StatutConnexion } from '../api/ws'
import {
  messageErreur,
  RAISONS_ANNULATION,
  RAISONS_FERMETURE,
  RAISONS_SORTIE_FILE,
} from '../jeu/libelles'
import { appliquerMessage, type EtatPartie } from '../jeu/partie'
import { alerter } from './alerte'

export type EtatFile =
  | { statut: 'hors' }
  | { statut: 'en_file'; mode: 'solo' | 'duo'; depuis: string; partenaire?: JoueurTable }

export interface Proposition extends MsgFileTrouvee {
  acceptes: number
  jaiAccepte: boolean
}

export interface Notification {
  id: number
  genre: 'info' | 'succes' | 'erreur'
  texte: string
}

interface Etat {
  moi: Moi | null
  sessionChargee: boolean
  nouveauJoueur: boolean
  connexion: StatutConnexion
  file: EtatFile
  proposition: Proposition | null
  invitationsRecues: MsgInvitationDuo[]
  invitationEnvoyee: MsgInvitationDuo | null
  partie: EtatPartie | null
  /** Chemin vers lequel l'interface doit naviguer (partie qui commence, table rejointe…). */
  redirection: string | null
  notifications: Notification[]
  regles: ReglesServeur | null
  bots: ProfilBot[] | null

  chargerSession: () => Promise<void>
  chargerRegles: () => Promise<void>
  chargerBots: () => Promise<void>
  connexionDev: (pseudo: string) => Promise<void>
  deconnexion: () => Promise<void>
  renommer: (pseudo: string) => Promise<void>
  creerTable: (options: Parameters<typeof api.creerTable>[0]) => Promise<void>
  envoyer: <T extends keyof CommandesClient>(
    type: T,
    ...data: CommandesClient[T] extends undefined ? [] : [CommandesClient[T]]
  ) => boolean
  notifier: (genre: Notification['genre'], texte: string) => void
  fermerNotification: (id: number) => void
  consommerRedirection: () => void
  oublierPartie: () => void
  marquerNouveauJoueur: (nouveau: boolean) => void
}

let prochainId = 1

const client = new ClientWS({
  message: (m) => recevoir(m),
  statut: (s) => useStore.setState({ connexion: s }),
  sessionExpiree: () => {
    useStore.setState({ moi: null })
    useStore.getState().notifier('info', 'Votre session a expiré, reconnectez-vous.')
  },
})

export const ELO_PAR_DEFAUT: ReglesServeur['elo'] = { initial: 1200, seuil_classement: 5, penalite_abandon: 15 }

export const useStore = create<Etat>()((set, get) => ({
  moi: null,
  sessionChargee: false,
  nouveauJoueur: false,
  connexion: 'hors_ligne',
  file: { statut: 'hors' },
  proposition: null,
  invitationsRecues: [],
  invitationEnvoyee: null,
  partie: null,
  redirection: null,
  notifications: [],
  regles: null,
  bots: null,

  chargerSession: async () => {
    try {
      const moi = await api.moi()
      set({ moi, sessionChargee: true })
      client.demarrer()
    } catch (e) {
      set({ moi: null, sessionChargee: true })
      if (!(e instanceof ErreurApi) || e.statut !== 401) {
        get().notifier('erreur', e instanceof Error ? e.message : 'Serveur injoignable.')
      }
    }
  },

  chargerRegles: async () => {
    if (get().regles) return
    try {
      set({ regles: await api.regles() })
    } catch {
      // Les règles par défaut du formulaire suffisent sans le serveur.
    }
  },

  chargerBots: async () => {
    if (get().bots) return
    try {
      set({ bots: (await api.bots()).bots })
    } catch {
      // Sans la liste, le serveur choisit lui-même le profil du bot.
    }
  },

  connexionDev: async (pseudo) => {
    await api.connexionDev(pseudo)
    await get().chargerSession()
  },

  deconnexion: async () => {
    client.arreter()
    try {
      await api.deconnexion()
    } finally {
      set({
        moi: null,
        file: { statut: 'hors' },
        proposition: null,
        invitationsRecues: [],
        invitationEnvoyee: null,
        partie: null,
      })
    }
  },

  renommer: async (pseudo) => {
    const j = await api.renommer(pseudo)
    set((s) => ({ moi: s.moi ? { ...s.moi, ...j } : s.moi }))
  },

  creerTable: async (options) => {
    try {
      const t = await api.creerTable(options)
      // La table est créée côté REST : on y rattache la connexion temps réel.
      get().envoyer('table.rejoindre', { table: t.table })
      set({ file: { statut: 'hors' }, redirection: '/jeu' })
    } catch (e) {
      if (e instanceof ErreurApi && e.code === 'deja_a_une_table') {
        get().notifier('info', 'Vous êtes déjà à une table.')
        set({ redirection: '/jeu' })
        return
      }
      throw e
    }
  },

  envoyer: (type, ...data) => {
    if (client.envoyer(type, ...data) === null) {
      get().notifier('erreur', 'Connexion au serveur en cours, réessayez dans un instant.')
      return false
    }
    return true
  },

  notifier: (genre, texte) => {
    const id = prochainId++
    set((s) => ({ notifications: [...s.notifications.slice(-4), { id, genre, texte }] }))
    setTimeout(() => get().fermerNotification(id), genre === 'erreur' ? 6000 : 4500)
  },

  fermerNotification: (id) => set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),

  consommerRedirection: () => set({ redirection: null }),

  oublierPartie: () => set({ partie: null }),

  marquerNouveauJoueur: (nouveau) => set({ nouveauJoueur: nouveau }),
}))

function recevoir(m: MessageServeur) {
  const { notifier } = useStore.getState()
  const set = useStore.setState

  switch (m.type) {
    case 'bienvenue':
      set((s) => ({ moi: s.moi ? { ...s.moi, pseudo: m.data.joueur.pseudo, elo: m.data.joueur.elo } : s.moi }))
      return

    case 'pong':
      return

    case 'erreur':
      notifier('erreur', messageErreur(m.data.message))
      return

    case 'table.fermee':
    case 'table.exclu': {
      const partie = useStore.getState().partie
      if (partie && partie.table.table === m.data.table && partie.table.statut !== 'terminee') {
        set({ partie: null })
      }
      const raison = m.type === 'table.exclu' ? 'exclu' : m.data.raison
      notifier(m.type === 'table.exclu' ? 'erreur' : 'info', RAISONS_FERMETURE[raison] ?? 'La table a été fermée.')
      return
    }

    case 'file.rejointe':
      set({ file: { statut: 'en_file', ...m.data }, proposition: null, invitationEnvoyee: null })
      return

    case 'file.quittee':
      set({ file: { statut: 'hors' } })
      if (m.data.raison !== 'demande') notifier('info', RAISONS_SORTIE_FILE[m.data.raison] ?? 'Vous avez quitté la file.')
      return

    case 'file.trouvee':
      set((s) => ({
        file: { statut: 'hors' },
        proposition: {
          ...m.data,
          // Les bots acceptent d'office.
          acceptes: [...m.data.equipe_a, ...m.data.equipe_b].filter((j) => j === null).length,
          jaiAccepte: s.proposition?.proposition === m.data.proposition && s.proposition.jaiAccepte,
        },
      }))
      alerter('Partie trouvée !')
      return

    case 'file.acceptation':
      set((s) =>
        s.proposition?.proposition === m.data.proposition
          ? { proposition: { ...s.proposition, acceptes: m.data.acceptes } }
          : {},
      )
      return

    case 'file.annulee': {
      const precedente = useStore.getState().proposition
      set({ proposition: null })
      if (m.data.en_file) {
        set((s) => ({
          file: s.file.statut === 'en_file' ? s.file : { statut: 'en_file', mode: 'solo', depuis: new Date().toISOString() },
        }))
      }
      const suite = m.data.en_file ? ' Vous restez dans la file.' : ''
      if (precedente) notifier('info', (RAISONS_ANNULATION[m.data.raison] ?? 'Partie annulée.') + suite)
      return
    }

    case 'duo.invitation':
      set((s) => ({
        invitationsRecues: [...s.invitationsRecues.filter((i) => i.invitation !== m.data.invitation), m.data],
      }))
      alerter(`${m.data.de.pseudo} vous invite en duo`)
      return

    case 'duo.envoyee':
      set({ invitationEnvoyee: m.data })
      return

    case 'duo.refusee':
      set({ invitationEnvoyee: null })
      notifier('info', `${m.data.a.pseudo} a décliné votre invitation.`)
      return

    case 'duo.expiree': {
      const { invitationEnvoyee } = useStore.getState()
      set((s) => ({
        invitationsRecues: s.invitationsRecues.filter((i) => i.invitation !== m.data.invitation),
        invitationEnvoyee: s.invitationEnvoyee?.invitation === m.data.invitation ? null : s.invitationEnvoyee,
      }))
      if (invitationEnvoyee?.invitation === m.data.invitation) notifier('info', `Votre invitation à ${m.data.a.pseudo} a expiré.`)
      return
    }

    default:
      recevoirPartie(m)
  }
}

function recevoirPartie(m: MessagePartie) {
  const etat = useStore.getState()
  const partie = appliquerMessage(etat.partie, m)
  useStore.setState({ partie })

  switch (m.type) {
    case 'partie.commencee':
      useStore.setState({ proposition: null, file: { statut: 'hors' }, redirection: '/jeu' })
      alerter('La partie commence !')
      return
    case 'partie.tour':
      if (partie && m.data.siege === partie.table.moi) alerter('À vous de jouer !')
      return
    case 'partie.terminee':
      // L'ELO a pu changer.
      void api.moi().then((moi) => useStore.setState({ moi }), () => undefined)
      return
  }
}
