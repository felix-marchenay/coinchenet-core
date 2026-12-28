import type { Enchere, ResultatMene, Scores } from '../api/types'
import { libelleValeur } from './libelles'
import { equipeDe } from './sieges'

export interface LigneDecompte {
  libelle: string
  points: Scores
}

const POINTS_BELOTE = 20

/** Décompose les points marqués d'une mène jouée ; la somme des lignes redonne toujours `r.points`. */
export function lignesDecompte(r: ResultatMene): LigneDecompte[] {
  if (!r.contrat) return []
  const attaque = equipeDe(r.preneur)
  const gagnante = r.reussi ? attaque : 1 - attaque
  const pour = (equipe: number | undefined, points: number): Scores => [equipe === 0 ? points : 0, equipe === 1 ? points : 0]

  const contrat = pour(gagnante, r.contrat.valeur * r.multiplicateur)
  const belote = pour(r.belote, POINTS_BELOTE)
  // Le reste dépend des règles de la table : points faits, prime fixe (chute, coinche), ou rien (contrat seul).
  const base: Scores = [r.points[0] - contrat[0] - belote[0], r.points[1] - contrat[1] - belote[1]]

  const lignes: LigneDecompte[] = []
  if (base[0] || base[1]) {
    const libelle = !r.reussi ? 'Prime de chute' : r.multiplicateur > 1 ? 'Prime de coinche' : 'Points des plis'
    lignes.push({ libelle, points: base })
  }
  const facteur = r.multiplicateur > 1 ? ` × ${r.multiplicateur}` : ''
  lignes.push({ libelle: `Contrat ${libelleValeur(r.contrat.valeur)}${facteur}`, points: contrat })
  if (r.belote !== undefined) lignes.push({ libelle: 'Belote', points: belote })
  return lignes
}

/** Range les enchères en tours de table : une colonne par joueur, à partir du premier à parler. */
export function toursEncheres(encheres: Enchere[]): (Enchere | undefined)[][] {
  const premier = encheres[0]?.siege ?? 0
  const tours: (Enchere | undefined)[][] = []
  let precedente = 4
  for (const e of encheres) {
    const colonne = (e.siege - premier + 4) % 4
    if (colonne <= precedente) tours.push([undefined, undefined, undefined, undefined])
    tours[tours.length - 1]![colonne] = e
    precedente = colonne
  }
  return tours
}
