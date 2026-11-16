import { api, ErreurApi, urlWebSocket } from './rest'
import type { CommandesClient, MessageServeur } from './types'

export type StatutConnexion = 'hors_ligne' | 'connexion' | 'en_ligne'

interface Ecouteurs {
  message: (m: MessageServeur) => void
  statut: (s: StatutConnexion) => void
  sessionExpiree: () => void
}

/**
 * Connexion WebSocket authentifiée par ticket (POST /auth/ticket), rouverte automatiquement.
 * Le serveur rattache seul la connexion à la partie ou à la file du joueur.
 */
export class ClientWS {
  private ws: WebSocket | null = null
  private actif = false
  private tentatives = 0
  private minuterie: ReturnType<typeof setTimeout> | undefined
  private compteur = 0
  private readonly ecouteurs: Ecouteurs

  constructor(ecouteurs: Ecouteurs) {
    this.ecouteurs = ecouteurs
  }

  demarrer() {
    if (this.actif) return
    this.actif = true
    void this.ouvrir()
  }

  arreter() {
    this.actif = false
    clearTimeout(this.minuterie)
    const ws = this.ws
    this.ws = null
    ws?.close(1000)
    this.ecouteurs.statut('hors_ligne')
  }

  /** Envoie une commande ; renvoie sa référence, ou null si la connexion n'est pas ouverte. */
  envoyer<T extends keyof CommandesClient>(type: T, ...data: CommandesClient[T] extends undefined ? [] : [CommandesClient[T]]): string | null {
    if (this.ws?.readyState !== WebSocket.OPEN) return null
    const ref = String(++this.compteur)
    this.ws.send(JSON.stringify(data.length ? { type, ref, data: data[0] } : { type, ref }))
    return ref
  }

  private async ouvrir() {
    this.ecouteurs.statut('connexion')
    let ticket: string
    try {
      ticket = (await api.ticket()).ticket
    } catch (e) {
      if (e instanceof ErreurApi && e.statut === 401) {
        this.actif = false
        this.ecouteurs.statut('hors_ligne')
        this.ecouteurs.sessionExpiree()
        return
      }
      this.reessayer()
      return
    }
    if (!this.actif) return

    const ws = new WebSocket(urlWebSocket(ticket))
    this.ws = ws
    ws.onopen = () => {
      this.tentatives = 0
      this.ecouteurs.statut('en_ligne')
    }
    ws.onmessage = (ev: MessageEvent<string>) => {
      let m: MessageServeur
      try {
        m = JSON.parse(ev.data) as MessageServeur
      } catch {
        return
      }
      this.ecouteurs.message(m)
    }
    ws.onclose = () => {
      if (this.ws !== ws) return
      this.ws = null
      if (this.actif) this.reessayer()
    }
  }

  private reessayer() {
    if (!this.actif) return
    this.ecouteurs.statut('connexion')
    const delai = Math.min(10_000, 500 * 2 ** this.tentatives++)
    clearTimeout(this.minuterie)
    this.minuterie = setTimeout(() => void this.ouvrir(), delai)
  }
}
