import type { ResultatMene, Scores as TScores } from '../api/types'
import { libelleContrat } from '../jeu/libelles'
import { equipeDe } from '../jeu/sieges'
import { NombreAnime } from './Effets'

interface Props {
  scores: TScores
  objectif: number
  historique: ResultatMene[]
  /** Mon équipe, pour afficher « Nous / Eux » ; sinon A / B. */
  equipe?: 0 | 1
  noms: [string, string]
  /** Numéro affiché et résultat de la mène choisie. */
  onDetail: (numero: number, resultat: ResultatMene) => void
}

function preneur(e: 0 | 1, equipe?: 0 | 1): string {
  if (equipe === undefined) return e === 0 ? 'A' : 'B'
  return e === equipe ? 'nous' : 'eux'
}

export function Scores({ scores, objectif, historique, equipe, noms, onDetail }: Props) {
  const ordre: (0 | 1)[] = equipe === 1 ? [1, 0] : [0, 1]
  const etiquettes = equipe === undefined ? ['Équipe A', 'Équipe B'] : ['Nous', 'Eux']
  const menes = historique.filter((r) => !r.redistribuee)
  const derniere = historique[historique.length - 1]
  const enTete = scores[ordre[0]!] === scores[ordre[1]!] ? undefined : scores[0] > scores[1] ? 0 : 1
  return (
    <section className="panneau scores">
      <div className="scores__totaux">
        {ordre.map((e, i) => (
          <div key={e} className={`scores__equipe scores__equipe--${e === 0 ? 'a' : 'b'} ${enTete === e ? 'scores__equipe--en-tete' : ''}`}>
            <span className="scores__nom">{etiquettes[i]}</span>
            <span className="scores__valeur">
              <NombreAnime valeur={scores[e]} />
            </span>
            {derniere && !derniere.redistribuee && derniere.points[e] > 0 && (
              <span key={historique.length} className="scores__gain">
                +{derniere.points[e]}
              </span>
            )}
            <span className="scores__joueurs">{noms[e]}</span>
            <div className="jauge jauge--fine">
              <div className="jauge__barre" style={{ width: `${Math.min(100, (scores[e] / objectif) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="scores__objectif">Objectif {objectif} points</div>
      {menes.length > 0 && (
        <div className="scores__defilement">
          <table className="scores__historique">
            <thead>
              <tr>
                <th>#</th>
                <th>Contrat</th>
                <th>{etiquettes[0]}</th>
                <th>{etiquettes[1]}</th>
              </tr>
            </thead>
            <tbody>
              {menes.map((r, i) => (
                <tr key={i} className={`scores__ligne ${r.reussi ? '' : 'scores__chute'}`} onClick={() => onDetail(i + 1, r)}>
                  <td>{i + 1}</td>
                  <td>
                    {/* Le clic remonte à la ligne ; le bouton la rend accessible au clavier. */}
                    <button type="button" className="scores__detail" title="Voir le détail de la mène">
                      {r.contrat ? libelleContrat(r.contrat, r.multiplicateur) : '–'}
                      <small> {preneur(equipeDe(r.preneur), equipe)}</small>
                      {r.capot !== undefined && <small> · capot</small>}
                    </button>
                  </td>
                  <td>{r.points[ordre[0]!]}</td>
                  <td>{r.points[ordre[1]!]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
