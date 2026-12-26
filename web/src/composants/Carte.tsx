import type { CSSProperties } from 'react'
import type { Carte as TCarte, Couleur, Valeur } from '../api/types'
import { estRouge, lireCarte } from '../jeu/cartes'
import { NOMS_ATOUTS } from '../jeu/libelles'
import { Symbole } from './Symbole'

interface Props {
  carte?: TCarte
  /** Dos de carte (main d'un adversaire). */
  cachee?: boolean
  taille?: 'petite' | 'normale'
  jouable?: boolean
  grisee?: boolean
  gagnante?: boolean
  onClick?: () => void
  className?: string
  style?: CSSProperties
}

// Colonne (0 à 2) et hauteur (en %) des symboles, disposés comme sur un jeu imprimé.
const G = 0
const M = 1
const D = 2
const PIPS: Partial<Record<Valeur, readonly [number, number][]>> = {
  '7': [[G, 0], [G, 50], [G, 100], [D, 0], [D, 50], [D, 100], [M, 25]],
  '8': [[G, 0], [G, 50], [G, 100], [D, 0], [D, 50], [D, 100], [M, 25], [M, 75]],
  '9': [[G, 0], [G, 33], [G, 67], [G, 100], [D, 0], [D, 33], [D, 67], [D, 100], [M, 50]],
  '10': [[G, 0], [G, 33], [G, 67], [G, 100], [D, 0], [D, 33], [D, 67], [D, 100], [M, 17], [M, 83]],
}

const NOMS_VALEURS: Record<Valeur, string> = {
  '7': 'Sept',
  '8': 'Huit',
  '9': 'Neuf',
  '10': 'Dix',
  V: 'Valet',
  D: 'Dame',
  R: 'Roi',
  A: 'As',
}

function Centre({ valeur, couleur, petite }: { valeur: Valeur; couleur: Couleur; petite: boolean }) {
  const figure = valeur === 'V' || valeur === 'D' || valeur === 'R'
  if (petite) {
    return <span className="carte__centre">{figure ? valeur : <Symbole couleur={couleur} />}</span>
  }
  if (figure) {
    return (
      <span className="carte__figure">
        <span className="carte__figure-lettre">{valeur}</span>
        <Symbole couleur={couleur} />
      </span>
    )
  }
  const pips = PIPS[valeur]
  if (!pips) {
    return (
      <span className="carte__as">
        <Symbole couleur={couleur} />
      </span>
    )
  }
  return (
    <span className="carte__pips">
      {pips.map(([x, y], i) => (
        <span key={i} className={`carte__pip ${y > 50 ? 'carte__pip--inverse' : ''}`} style={{ left: `${x * 50}%`, top: `${y}%` }}>
          <Symbole couleur={couleur} />
        </span>
      ))}
    </span>
  )
}

export function Carte({ carte, cachee, taille = 'normale', jouable, grisee, gagnante, onClick, className = '', style }: Props) {
  const classes = ['carte', `carte--${taille}`, className]
  if (cachee || !carte) {
    return <div className={[...classes, 'carte--dos'].join(' ')} style={style} aria-hidden="true" />
  }
  const { valeur, couleur } = lireCarte(carte)
  classes.push(estRouge(couleur) ? 'carte--rouge' : 'carte--noire')
  if (jouable) classes.push('carte--jouable')
  if (grisee) classes.push('carte--grisee')
  if (gagnante) classes.push('carte--gagnante')
  const coin = (
    <>
      <span className={`carte__valeur ${valeur === '10' ? 'carte__valeur--dix' : ''}`}>{valeur}</span>
      <Symbole couleur={couleur} />
    </>
  )
  const contenu = (
    <>
      <span className="carte__coin">{coin}</span>
      <Centre valeur={valeur} couleur={couleur} petite={taille === 'petite'} />
      <span className="carte__coin carte__coin--bas">{coin}</span>
    </>
  )
  const libelle = `${NOMS_VALEURS[valeur]} de ${NOMS_ATOUTS[couleur].toLowerCase()}`
  if (onClick) {
    return (
      <button type="button" className={classes.join(' ')} style={style} onClick={onClick} disabled={!jouable} aria-label={libelle}>
        {contenu}
      </button>
    )
  }
  return (
    <div className={classes.join(' ')} style={style} role="img" aria-label={libelle}>
      {contenu}
    </div>
  )
}
