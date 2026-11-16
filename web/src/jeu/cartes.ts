import type { Atout, Carte, Couleur, Valeur } from '../api/types'

export const COULEURS: readonly Couleur[] = ['coeur', 'carreau', 'trefle', 'pique']
export const VALEURS: readonly Valeur[] = ['7', '8', '9', '10', 'V', 'D', 'R', 'A']

export const SYMBOLES: Record<Couleur, string> = { coeur: '♥', carreau: '♦', trefle: '♣', pique: '♠' }

const rangAtout: Record<Valeur, number> = { '7': 0, '8': 1, D: 2, R: 3, '10': 4, A: 5, '9': 6, V: 7 }
const rangCouleur: Record<Valeur, number> = { '7': 0, '8': 1, '9': 2, V: 3, D: 4, R: 5, '10': 6, A: 7 }

// Cycle alterné noir / rouge : toute rotation garde l'alternance des couleurs dans la main.
const ordreCouleurs: readonly Couleur[] = ['pique', 'coeur', 'trefle', 'carreau']

export function lireCarte(carte: Carte): { valeur: Valeur; couleur: Couleur } {
  const i = carte.lastIndexOf('-')
  return { valeur: carte.slice(0, i) as Valeur, couleur: carte.slice(i + 1) as Couleur }
}

export const estRouge = (couleur: Couleur) => couleur === 'coeur' || couleur === 'carreau'

export const estCouleur = (atout: Atout | undefined): atout is Couleur =>
  atout !== undefined && (COULEURS as readonly string[]).includes(atout)

export function estAtout(carte: Carte, atout: Atout | undefined): boolean {
  return atout === 'tout-atout' || (estCouleur(atout) && lireCarte(carte).couleur === atout)
}

export function rang(carte: Carte, atout: Atout | undefined): number {
  const { valeur } = lireCarte(carte)
  return estAtout(carte, atout) ? rangAtout[valeur] : rangCouleur[valeur]
}

/** Trie une main par couleur (l'atout en tête, couleurs alternées) puis de la plus forte à la plus faible. */
export function trierMain(main: readonly Carte[], atout?: Atout): Carte[] {
  let ordre = ordreCouleurs
  if (estCouleur(atout)) {
    const i = ordreCouleurs.indexOf(atout)
    ordre = [...ordreCouleurs.slice(i), ...ordreCouleurs.slice(0, i)]
  }
  return [...main].sort((a, b) => {
    const ca = ordre.indexOf(lireCarte(a).couleur)
    const cb = ordre.indexOf(lireCarte(b).couleur)
    return ca !== cb ? ca - cb : rang(b, atout) - rang(a, atout)
  })
}

/** Détenteur de la belote (roi et dame d'atout) dans une main, pour un contrat à la couleur. */
export function aBelote(main: readonly Carte[], atout: Atout | undefined): boolean {
  return estCouleur(atout) && main.includes(`R-${atout}`) && main.includes(`D-${atout}`)
}

export function libelleCarte(carte: Carte): string {
  const { valeur, couleur } = lireCarte(carte)
  return valeur + SYMBOLES[couleur]
}
