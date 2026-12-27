// Types du protocole client ↔ serveur (docs/protocole.md du dépôt coinchenet-core).

export type Couleur = 'coeur' | 'carreau' | 'trefle' | 'pique'
export type Valeur = '7' | '8' | '9' | '10' | 'V' | 'D' | 'R' | 'A'
export type Carte = `${Valeur}-${Couleur}`
export type Atout = Couleur | 'sans-atout' | 'tout-atout'
/** Sièges 0 à 3 ; l'équipe A (0) occupe les sièges 0 et 2, l'équipe B (1) les sièges 1 et 3. */
export type Siege = number
export type Equipe = 0 | 1
export type Scores = [number, number]

export type Phase = 'encheres' | 'jeu' | 'terminee'
export type ActionEnchere = 'passe' | 'annonce' | 'coinche' | 'surcoinche'
export type Decompte = 'faits-et-contrat' | 'contrat-seul'
export type Distribution = 'traditionnelle' | 'aleatoire'
export type TypeTable = 'classee' | 'privee' | 'avec_bots'
export type StatutTable = 'attente' | 'en_cours' | 'terminee'
export type StatutSiege = 'connecte' | 'deconnecte' | 'absent' | 'bot' | 'abandon'
export type CauseFin = 'score' | 'forfait'

export interface Contrat {
  atout: Atout
  valeur: number
}

export interface Enchere {
  siege: Siege
  action: ActionEnchere
  contrat?: Contrat
}

export interface CarteJouee {
  siege: Siege
  carte: Carte
}

export interface Pli {
  entame: Siege
  cartes: CarteJouee[]
  gagnant: Siege
}

export interface OptionsEnchere {
  passe: boolean
  annonce_min?: number
  coinche: boolean
  surcoinche: boolean
}

export interface ResultatMene {
  redistribuee: boolean
  contrat?: Contrat
  preneur: Siege
  multiplicateur: number
  plis_gagnes: Scores
  points_faits: Scores
  belote?: Equipe
  capot?: Equipe
  reussi: boolean
  points: Scores
}

export interface Regles {
  objectif: number
  decompte: Decompte
  distribution: Distribution
}

export interface Options {
  regles: Regles
  delai_action: number
}

export interface VueMene {
  numero: number
  donneur: Siege
  phase: Phase
  tour: Siege
  encheres: Enchere[]
  contrat?: Contrat
  preneur?: Siege
  multiplicateur: number
  pli_en_cours: Pli
  plis: Pli[]
  nb_cartes: [number, number, number, number]
  belote?: Siege
  belote_jouees: number
  resultat?: ResultatMene
  cartes_jouables?: Carte[]
  options_enchere?: OptionsEnchere
}

export interface Vue {
  siege: Siege
  regles: Regles
  scores: Scores
  historique: ResultatMene[]
  mene?: VueMene
  main: Carte[]
  terminee: boolean
  gagnante?: Equipe
  forfait: boolean
}

/** Famille de bots : elle décide de leur façon de jouer. */
export interface ProfilBot {
  id: string
  famille: string
  style: string
  description: string
}

export interface JoueurTable {
  id: string
  pseudo: string
  elo: number
}

export interface EtatSiege {
  joueur?: JoueurTable
  bot: boolean
  profil?: string
  statut: StatutSiege
  retour_avant?: string
}

export interface VariationElo {
  joueur: string
  avant: number
  apres: number
  delta: number
}

export interface FinPartie {
  gagnante: Equipe
  cause: CauseFin
  scores: Scores
  elo?: VariationElo[]
}

export interface MessageChat {
  siege: Siege
  pseudo: string
  texte?: string
  message?: string
}

export interface EtatTable {
  table: string
  seq: number
  type: TypeTable
  statut: StatutTable
  code?: string
  createur?: string
  options: Options
  sieges: (EtatSiege | null)[]
  moi?: Siege
  echeance?: string
  jeu?: Vue
  fin?: FinPartie
  chat?: MessageChat[]
}

// --- Messages serveur ---

export interface Entete {
  table: string
  seq: number
}

export interface MsgDonne extends Entete {
  mene: number
  donneur: Siege
  main: Carte[]
}

export interface MsgTour extends Entete {
  siege: Siege
  phase: Phase
  echeance?: string
  cartes_jouables?: Carte[]
  options_enchere?: OptionsEnchere
}

export interface MsgEnchere extends Entete, Enchere {}

export interface MsgContrat extends Entete {
  contrat: Contrat
  preneur: Siege
  multiplicateur: number
}

export interface MsgRedistribution extends Entete {
  mene: number
}

export interface MsgCarte extends Entete {
  siege: Siege
  carte: Carte
  belote?: 'belote' | 'rebelote'
}

export interface MsgPli extends Entete {
  pli: Pli
  points: number
}

export interface MsgMene extends Entete {
  mene: number
  resultat: ResultatMene
  scores: Scores
}

export interface MsgStatut extends Entete {
  siege: Siege
  statut: StatutSiege
  retour_avant?: string
}

export interface MsgChat extends MessageChat {
  table: string
  seq?: number
}

export interface MsgTerminee extends Entete, FinPartie {}

export interface MsgCommencee {
  table: string
  type: TypeTable
}

export interface MsgFermee {
  table: string
  raison: string
}

export interface MsgBienvenue {
  joueur: JoueurTable
  connexion: string
}

export interface MsgFileRejointe {
  mode: 'solo' | 'duo'
  depuis: string
  partenaire?: JoueurTable
}

export interface MsgFileQuittee {
  raison: 'demande' | 'deconnexion' | 'partenaire'
}

export interface MsgFileTrouvee {
  proposition: string
  expire_le: string
  /** classee dès que chaque équipe compte un humain, sinon avec_bots. */
  type: TypeTable
  /** null : siège tenu par un bot. */
  equipe_a: [JoueurTable | null, JoueurTable | null]
  equipe_b: [JoueurTable | null, JoueurTable | null]
}

export interface MsgFileAcceptation {
  proposition: string
  acceptes: number
}

export interface MsgFileAnnulee {
  proposition: string
  raison: 'refus' | 'delai' | 'erreur'
  en_file: boolean
}

export interface MsgInvitationDuo {
  invitation: string
  de: JoueurTable
  a: JoueurTable
  expire_le: string
}

export interface ErreurProtocole {
  code: string
  message: string
}

export type MessageServeur =
  | { type: 'bienvenue'; data: MsgBienvenue }
  | { type: 'pong'; ref?: string }
  | { type: 'erreur'; ref?: string; data: ErreurProtocole }
  | { type: 'partie.etat'; data: EtatTable }
  | { type: 'partie.commencee'; data: MsgCommencee }
  | { type: 'partie.donne'; data: MsgDonne }
  | { type: 'partie.tour'; data: MsgTour }
  | { type: 'partie.enchere'; data: MsgEnchere }
  | { type: 'partie.contrat'; data: MsgContrat }
  | { type: 'partie.redistribution'; data: MsgRedistribution }
  | { type: 'partie.carte'; data: MsgCarte }
  | { type: 'partie.pli'; data: MsgPli }
  | { type: 'partie.mene'; data: MsgMene }
  | { type: 'partie.statut'; data: MsgStatut }
  | { type: 'partie.chat'; data: MsgChat }
  | { type: 'partie.terminee'; data: MsgTerminee }
  | { type: 'table.fermee'; data: MsgFermee }
  | { type: 'table.exclu'; data: MsgFermee }
  | { type: 'file.rejointe'; data: MsgFileRejointe }
  | { type: 'file.quittee'; data: MsgFileQuittee }
  | { type: 'file.trouvee'; data: MsgFileTrouvee }
  | { type: 'file.acceptation'; data: MsgFileAcceptation }
  | { type: 'file.annulee'; data: MsgFileAnnulee }
  | { type: 'duo.invitation'; data: MsgInvitationDuo }
  | { type: 'duo.envoyee'; data: MsgInvitationDuo }
  | { type: 'duo.refusee'; data: MsgInvitationDuo }
  | { type: 'duo.expiree'; data: MsgInvitationDuo }

export type MessagePartie = Extract<MessageServeur, { type: `partie.${string}` }>

// --- Messages client ---

export type DonneesEnchere =
  | { action: 'annonce'; valeur: number; atout: Atout }
  | { action: 'passe' | 'coinche' | 'surcoinche' }

export interface CommandesClient {
  ping: undefined
  'file.rejoindre': undefined
  'file.quitter': undefined
  'file.accepter': { proposition: string }
  'file.refuser': { proposition: string }
  'duo.inviter': { pseudo: string }
  'duo.repondre': { invitation: string; accepte: boolean }
  'table.rejoindre': { code: string } | { table: string }
  'table.etat': undefined
  'table.siege': { siege: Siege }
  'table.bot': { siege: Siege; profil?: string }
  'table.liberer': { siege: Siege }
  'table.lancer': undefined
  'table.quitter': undefined
  'partie.encherir': DonneesEnchere
  'partie.jouer': { carte: Carte }
  'partie.present': undefined
  'partie.abandonner': undefined
  'partie.chat': { texte: string } | { message: string }
}

// --- API REST ---

export interface Joueur {
  id: string
  pseudo: string
  elo: number
  elo_max: number
  nb_parties: number
  nb_victoires: number
  provisoire: boolean
  rang?: number
  cree_le: string
}

export interface Moi extends Joueur {
  table?: string
}

export interface LigneClassement {
  rang: number
  id: string
  pseudo: string
  elo: number
  nb_parties: number
  nb_victoires: number
}

export interface PageClassement {
  lignes: LigneClassement[]
  total: number
  page: number
  taille: number
}

export interface Participant {
  siege: Siege
  joueur?: string
  pseudo: string
  bot: boolean
  elo_avant?: number
  elo_apres?: number
  abandon: boolean
}

export interface ResumePartie {
  id: string
  type: TypeTable
  statut: 'en_cours' | 'terminee' | 'annulee'
  cause?: CauseFin
  equipe_gagnante?: Equipe
  scores?: Scores
  options: Options
  debut: string
  fin?: string
  participants: Participant[]
}

export interface PageParties {
  parties: ResumePartie[]
  suivant?: string
}

/** Partie terminée, avec les scores cumulés après chaque mène. */
export interface PartieJouee extends ResumePartie {
  menes: Scores[]
}

export interface PagePartiesJouees {
  parties: PartieJouee[]
  suivant?: string
}

export interface PointElo {
  partie: string
  date: string
  elo: number
  delta: number
}

export interface Evenement {
  seq: number
  type: string
  donnees: unknown
  horodatage: string
}

export interface Replay {
  partie: ResumePartie
  evenements: Evenement[]
}

export interface ReglesServeur {
  defaut: Options
  classees: Options
  objectif: { min: number; max: number; pas: number }
  decomptes: Decompte[]
  distributions: Distribution[]
  delais_action: number[]
  messages_predefinis: string[]
  elo: { initial: number; seuil_classement: number; penalite_abandon: number }
}

export interface TableCreee {
  table: string
  code: string
  options: Options
}
