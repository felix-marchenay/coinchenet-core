import { Link } from 'react-router'
import type { ResumePartie } from '../api/types'
import { TYPES_TABLE } from '../jeu/libelles'
import { equipeDe } from '../jeu/sieges'
import { dateLisible } from '../outils/temps'

/** Une partie de l'historique, vue par l'un de ses joueurs. */
export function LignePartie({ partie, joueur }: { partie: ResumePartie; joueur: string }) {
  const moi = partie.participants.find((p) => p.joueur === joueur)
  const equipe = moi ? equipeDe(moi.siege) : 0
  const partenaire = partie.participants.find((p) => moi && p.siege === (moi.siege + 2) % 4)
  const adversaires = partie.participants.filter((p) => equipeDe(p.siege) !== equipe)
  const annulee = partie.statut === 'annulee'
  const victoire = !annulee && partie.equipe_gagnante === equipe
  const delta = moi?.elo_avant !== undefined && moi.elo_apres !== undefined ? moi.elo_apres - moi.elo_avant : undefined
  const resultat = annulee ? 'Annulée' : victoire ? 'Victoire' : 'Défaite'

  return (
    <li className="ligne-partie">
      <Link to={`/partie/${partie.id}`}>
        <span className={`ligne-partie__resultat ligne-partie__resultat--${annulee ? 'annulee' : victoire ? 'victoire' : 'defaite'}`}>
          {resultat}
        </span>
        <span className="ligne-partie__detail">
          <span>
            {partenaire && <>avec {partenaire.pseudo} </>}contre {adversaires.map((a) => a.pseudo).join(' & ')}
          </span>
          <small className="discret">
            {TYPES_TABLE[partie.type]} · {dateLisible(partie.debut)}
            {partie.cause === 'forfait' && ' · forfait'}
          </small>
        </span>
        {partie.scores && (
          <span className="ligne-partie__score">
            {partie.scores[equipe]} – {partie.scores[1 - equipe]}
          </span>
        )}
        {delta !== undefined && (
          <span className={`ligne-partie__elo ${delta >= 0 ? 'positif' : 'negatif'}`}>{delta >= 0 ? `+${delta}` : delta}</span>
        )}
      </Link>
    </li>
  )
}
