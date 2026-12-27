import type {
  Carte,
  CarteJouee,
  Contrat,
  Enchere,
  Evenement,
  FinPartie,
  JoueurTable,
  MessageChat,
  Options,
  Phase,
  Pli,
  ResultatMene,
  Scores,
  Siege,
  TypeTable,
} from '../api/types'
import { distribuer } from './distribution'
import { libelleCarte } from './cartes'
import { libelleContrat, libelleEnchere } from './libelles'
import { equipeDe, suivant } from './sieges'

export interface SiegeReplay {
  joueur?: JoueurTable
  bot: boolean
}

export interface ImageReplay {
  seq: number
  horodatage: string
  description: string
  acteur?: Siege
  mene: number
  donneur?: Siege
  mains: Carte[][]
  encheres: Enchere[]
  contrat?: Contrat
  preneur?: Siege
  multiplicateur: number
  pli: CarteJouee[]
  gagnantPli?: Siege
  plisGagnes: Scores
  scores: Scores
  resultat?: ResultatMene
  phase?: Phase
  belote?: { siege: Siege; annonce: 'belote' | 'rebelote' }
  tour?: Siege
  abandons: Siege[]
  fin?: FinPartie
}

export interface PartieRejouee {
  type: TypeTable
  options?: Options
  sieges: SiegeReplay[]
  images: ImageReplay[]
  chat: (MessageChat & { seq: number })[]
  /** Index de la première image de chaque mène (pour la navigation). */
  debutsMenes: { mene: number; index: number }[]
}

interface DonneesPartieCreee {
  type: TypeTable
  options: Options
  sieges: SiegeReplay[]
  premier_donneur: Siege
}

/** Rejoue le journal d'une partie terminée et produit une image de l'état après chaque événement. */
export function rejouer(evenements: readonly Evenement[]): PartieRejouee {
  const partie: PartieRejouee = { type: 'privee', sieges: [], images: [], chat: [], debutsMenes: [] }
  const nom = (s: Siege) => partie.sieges[s]?.joueur?.pseudo ?? `Siège ${s + 1}`

  let courant: Omit<ImageReplay, 'seq' | 'horodatage' | 'description' | 'acteur'> = {
    mene: 0,
    mains: [[], [], [], []],
    encheres: [],
    multiplicateur: 1,
    pli: [],
    plisGagnes: [0, 0],
    scores: [0, 0],
    abandons: [],
  }

  const ajouter = (e: Evenement, description: string, acteur?: Siege) => {
    partie.images.push({ ...structuredClone(courant), seq: e.seq, horodatage: e.horodatage, description, acteur })
  }

  for (const e of [...evenements].sort((a, b) => a.seq - b.seq)) {
    const d = e.donnees as Record<string, unknown>
    switch (e.type) {
      case 'partie_creee': {
        const pc = d as unknown as DonneesPartieCreee
        partie.type = pc.type
        partie.options = pc.options
        partie.sieges = pc.sieges
        ajouter(e, 'La partie commence.')
        break
      }

      case 'donne': {
        const { mene, donneur, paquet } = d as { mene: number; donneur: Siege; paquet: Carte[] }
        courant = {
          ...courant,
          mene,
          donneur,
          mains: distribuer(paquet, donneur),
          encheres: [],
          contrat: undefined,
          preneur: undefined,
          multiplicateur: 1,
          pli: [],
          gagnantPli: undefined,
          plisGagnes: [0, 0],
          resultat: undefined,
          belote: undefined,
          phase: 'encheres',
          tour: suivant(donneur),
        }
        partie.debutsMenes.push({ mene, index: partie.images.length })
        ajouter(e, `Mène ${mene} : ${nom(donneur)} distribue.`, donneur)
        break
      }

      case 'enchere': {
        const en = d as unknown as Enchere
        courant.encheres = [...courant.encheres, en]
        if (en.action === 'annonce' && en.contrat) {
          courant.contrat = en.contrat
          courant.preneur = en.siege
        } else if (en.action === 'coinche') {
          courant.multiplicateur = 2
        } else if (en.action === 'surcoinche') {
          courant.multiplicateur = 4
        }
        courant.tour = suivant(en.siege)
        ajouter(e, `${nom(en.siege)} : ${libelleEnchere(en)}`, en.siege)
        break
      }

      case 'contrat': {
        const c = d as { contrat: Contrat; preneur: Siege; multiplicateur: number }
        courant.contrat = c.contrat
        courant.preneur = c.preneur
        courant.multiplicateur = c.multiplicateur
        courant.phase = 'jeu'
        courant.tour = courant.donneur !== undefined ? suivant(courant.donneur) : undefined
        ajouter(e, `Contrat : ${libelleContrat(c.contrat, c.multiplicateur)} par ${nom(c.preneur)}.`, c.preneur)
        break
      }

      case 'redistribution':
        courant.phase = 'terminee'
        courant.tour = undefined
        ajouter(e, 'Tout le monde passe : on redistribue.')
        break

      case 'carte': {
        const { siege, carte, belote } = d as { siege: Siege; carte: Carte; belote?: 'belote' | 'rebelote' }
        if (courant.gagnantPli !== undefined) {
          courant.pli = []
          courant.gagnantPli = undefined
        }
        courant.mains = courant.mains.map((m, s) => (s === siege ? m.filter((c) => c !== carte) : m))
        courant.pli = [...courant.pli, { siege, carte }]
        if (belote) courant.belote = { siege, annonce: belote }
        courant.tour = suivant(siege)
        const annonce = belote === 'belote' ? ' — Belote !' : belote === 'rebelote' ? ' — Rebelote !' : ''
        ajouter(e, `${nom(siege)} joue ${libelleCarte(carte)}${annonce}`, siege)
        break
      }

      case 'pli': {
        const { pli, points } = d as { pli: Pli; points: number }
        courant.gagnantPli = pli.gagnant
        const plis: Scores = [...courant.plisGagnes]
        plis[equipeDe(pli.gagnant)] += 1
        courant.plisGagnes = plis
        courant.tour = pli.gagnant
        ajouter(e, `${nom(pli.gagnant)} remporte le pli (${points} points).`, pli.gagnant)
        break
      }

      case 'mene': {
        const { mene, resultat, scores } = d as { mene: number; resultat: ResultatMene; scores: Scores }
        courant.resultat = resultat
        courant.scores = scores
        courant.phase = 'terminee'
        courant.tour = undefined
        const issue = resultat.reussi ? 'réussi' : 'chuté'
        ajouter(e, `Fin de la mène ${mene} : contrat ${issue}, ${resultat.points[0]} à ${resultat.points[1]}.`)
        break
      }

      case 'abandon': {
        const { siege } = d as { siege: Siege }
        courant.abandons = [...courant.abandons, siege]
        ajouter(e, `${nom(siege)} abandonne.`, siege)
        break
      }

      case 'chat':
        partie.chat.push({ ...(d as unknown as MessageChat), seq: e.seq })
        break

      case 'partie_terminee': {
        const fin = d as unknown as FinPartie
        courant.fin = fin
        courant.scores = fin.scores
        courant.tour = undefined
        const cause = fin.cause === 'forfait' ? ' par forfait' : ''
        ajouter(e, `Victoire de l’équipe ${fin.gagnante === 0 ? 'A' : 'B'}${cause}, ${fin.scores[0]} à ${fin.scores[1]}.`)
        break
      }
    }
  }
  return partie
}
