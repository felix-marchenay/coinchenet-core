import type { Carte as TCarte } from '../api/types'
import { estRouge, lireCarte, SYMBOLES } from '../jeu/cartes'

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
}

export function Carte({ carte, cachee, taille = 'normale', jouable, grisee, gagnante, onClick, className = '' }: Props) {
  const classes = ['carte', `carte--${taille}`, className]
  if (cachee || !carte) {
    return <div className={[...classes, 'carte--dos'].join(' ')} aria-hidden="true" />
  }
  const { valeur, couleur } = lireCarte(carte)
  const symbole = SYMBOLES[couleur]
  classes.push(estRouge(couleur) ? 'carte--rouge' : 'carte--noire')
  if (jouable) classes.push('carte--jouable')
  if (grisee) classes.push('carte--grisee')
  if (gagnante) classes.push('carte--gagnante')
  const contenu = (
    <>
      <span className="carte__coin">
        {valeur}
        <br />
        {symbole}
      </span>
      <span className="carte__centre">{['V', 'D', 'R'].includes(valeur) ? valeur : symbole}</span>
      <span className="carte__coin carte__coin--bas">
        {valeur}
        <br />
        {symbole}
      </span>
    </>
  )
  const libelle = `${valeur} de ${couleur}`
  if (onClick) {
    return (
      <button type="button" className={classes.join(' ')} onClick={onClick} disabled={!jouable} aria-label={libelle}>
        {contenu}
      </button>
    )
  }
  return (
    <div className={classes.join(' ')} role="img" aria-label={libelle}>
      {contenu}
    </div>
  )
}
