import type { ResultatMene, Scores as TScores } from '../api/types'
import { libelleContrat } from '../jeu/libelles'
import { equipeDe } from '../jeu/sieges'

interface Props {
  scores: TScores
  objectif: number
  historique: ResultatMene[]
  /** Mon équipe, pour afficher « Nous / Eux » ; sinon A / B. */
  equipe?: 0 | 1
  noms: [string, string]
}

function preneur(e: 0 | 1, equipe?: 0 | 1): string {
  if (equipe === undefined) return e === 0 ? 'A' : 'B'
  return e === equipe ? 'nous' : 'eux'
}

export function Scores({ scores, objectif, historique, equipe, noms }: Props) {
  const ordre: (0 | 1)[] = equipe === 1 ? [1, 0] : [0, 1]
  const etiquettes = equipe === undefined ? ['Équipe A', 'Équipe B'] : ['Nous', 'Eux']
  const menes = historique.filter((r) => !r.redistribuee)
  return (
    <section className="panneau scores">
      <div className="scores__totaux">
        {ordre.map((e, i) => (
          <div key={e} className={`scores__equipe scores__equipe--${e === 0 ? 'a' : 'b'}`}>
            <span className="scores__nom">{etiquettes[i]}</span>
            <span className="scores__valeur">{scores[e]}</span>
            <span className="scores__joueurs">{noms[e]}</span>
            <div className="jauge jauge--fine">
              <div className="jauge__barre" style={{ width: `${Math.min(100, (scores[e] / objectif) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="discret centre">Objectif {objectif} points</div>
      {menes.length > 0 && (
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
              <tr key={i} className={r.reussi ? '' : 'scores__chute'}>
                <td>{i + 1}</td>
                <td>
                  {r.contrat ? libelleContrat(r.contrat, r.multiplicateur) : '–'}
                  <small> {preneur(equipeDe(r.preneur), equipe)}</small>
                  {r.capot !== undefined && <small> · capot</small>}
                </td>
                <td>{r.points[ordre[0]!]}</td>
                <td>{r.points[ordre[1]!]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
