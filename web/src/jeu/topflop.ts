import type { Equipe, PartieJouee } from '../api/types'

export type Categorie = 'carton' | 'serree' | 'remontada' | 'marathon' | 'eclair'

export interface Exploit {
  partie: PartieJouee
  valeur: number
}

interface Definition {
  titre: string
  explication: string
  vide: string
  ordre: 'decroissant' | 'croissant'
  mesure: (p: PartieJouee) => number
  /** Valeur en dessous de laquelle la partie ne mérite pas la mention. */
  minimum?: number
  valeur: (v: number) => string
}

const ecart = (p: PartieJouee) => (p.scores ? Math.abs(p.scores[0] - p.scores[1]) : 0)
const nbMenes = (p: PartieJouee) => p.menes.length
const points = (v: number) => `${v} pt${v > 1 ? 's' : ''}`
const menes = (v: number) => `${v} mène${v > 1 ? 's' : ''}`

/** Plus gros retard rattrapé par l'équipe gagnante, 0 si elle n'a jamais été menée. */
export function retardComble(p: PartieJouee): number {
  const g = p.equipe_gagnante
  if (g === undefined) return 0
  const perdante = (1 - g) as Equipe
  return p.menes.reduce((max, s) => Math.max(max, s[perdante] - s[g]), 0)
}

export const CATEGORIES: Record<Categorie, Definition> = {
  carton: {
    titre: 'Le carton',
    explication: 'Le plus gros écart au score final.',
    vide: 'Pas encore de partie.',
    ordre: 'decroissant',
    mesure: ecart,
    valeur: points,
  },
  serree: {
    titre: 'La plus serrée',
    explication: 'Le plus petit écart au score final.',
    vide: 'Pas encore de partie.',
    ordre: 'croissant',
    mesure: ecart,
    valeur: points,
  },
  remontada: {
    titre: 'La remontada',
    explication: 'Le plus gros retard rattrapé par les vainqueurs.',
    vide: 'Pas encore de remontada.',
    ordre: 'decroissant',
    mesure: retardComble,
    minimum: 1,
    valeur: (v) => `−${points(v)}`,
  },
  marathon: {
    titre: 'Le marathon',
    explication: 'Le plus de mènes pour atteindre l’objectif.',
    vide: 'Pas encore de partie.',
    ordre: 'decroissant',
    mesure: nbMenes,
    valeur: menes,
  },
  eclair: {
    titre: 'L’éclair',
    explication: 'Le moins de mènes pour atteindre l’objectif.',
    vide: 'Pas encore de partie.',
    ordre: 'croissant',
    mesure: nbMenes,
    valeur: menes,
  },
}

export const TOUTES_CATEGORIES = Object.keys(CATEGORIES) as Categorie[]
export const CATEGORIES_ACCUEIL: readonly Categorie[] = ['carton', 'serree', 'remontada']

// Un forfait fausse l'écart comme le nombre de mènes.
const alleeAuBout = (p: PartieJouee) =>
  p.cause === 'score' && p.scores !== undefined && p.equipe_gagnante !== undefined && p.menes.length > 0

/** Les n meilleures parties de la catégorie ; à égalité, la première de la liste (la plus récente). */
export function classer(parties: PartieJouee[], categorie: Categorie, n = 3): Exploit[] {
  const { mesure, ordre, minimum = -Infinity } = CATEGORIES[categorie]
  const sens = ordre === 'decroissant' ? -1 : 1
  return parties
    .filter(alleeAuBout)
    .map((partie) => ({ partie, valeur: mesure(partie) }))
    .filter((e) => e.valeur >= minimum)
    .sort((a, b) => sens * (a.valeur - b.valeur))
    .slice(0, n)
}
