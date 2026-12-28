import type { Equipe, ResultatMene, Scores } from '../api/types'
import { lignesDecompte, toursEncheres } from '../jeu/decompte'
import { CAPOT } from '../jeu/libelles'
import { equipeDe } from '../jeu/sieges'
import { Modale } from './Modale'
import { LibelleContrat, LibelleEnchere } from './Symbole'

interface Props {
  numero: number
  resultat: ResultatMene
  equipe: Equipe
  /** Pseudos par siège. */
  noms: string[]
  onFermer: () => void
}

function Ligne({ libelle, points, equipe, marques }: { libelle: string; points: Scores; equipe: Equipe; marques?: boolean }) {
  const valeur = (n: number) => (!marques ? n : n > 0 ? `+${n}` : '–')
  return (
    <tr>
      <td>{libelle}</td>
      <td>{valeur(points[equipe])}</td>
      <td>{valeur(points[equipe === 0 ? 1 : 0])}</td>
    </tr>
  )
}

export function ModaleMene({ numero, resultat: r, equipe, noms, onFermer }: Props) {
  const attaque = equipeDe(r.preneur)
  const tours = toursEncheres(r.encheres ?? [])
  const premier = r.encheres?.[0]?.siege ?? 0
  const beloteAttaque = r.belote === attaque
  const nousPrenons = attaque === equipe

  return (
    <Modale
      titre={`Mène ${numero}`}
      className="detail-mene"
      onFermer={onFermer}
      actions={
        <button type="button" className="bouton bouton--secondaire" onClick={onFermer}>
          Fermer
        </button>
      }
    >
      <p className="detail-mene__contrat">
        {r.contrat && <LibelleContrat contrat={r.contrat} multiplicateur={r.multiplicateur} />}
        <span className="discret">par {noms[r.preneur]}</span>
        <strong className={r.reussi ? 'positif' : 'negatif'}>{r.reussi ? 'Réussi' : 'Chuté'}</strong>
      </p>
      {r.contrat && (
        <p className="discret">
          {nousPrenons ? 'Nous avons' : 'Ils ont'} fait{' '}
          {r.contrat.valeur >= CAPOT
            ? `${r.plis_gagnes[attaque]} plis sur 8.`
            : `${r.points_faits[attaque] + (beloteAttaque ? 20 : 0)} points${beloteAttaque ? ', belote comprise,' : ''} pour ${r.contrat.valeur} demandés.`}
        </p>
      )}

      <div className="detail-mene__colonnes">
        {tours.length > 0 && (
          <section>
            <h3>Annonces</h3>
            <table className="detail-mene__annonces">
              <thead>
                <tr>
                  {[0, 1, 2, 3].map((i) => {
                    const s = (premier + i) % 4
                    return (
                      <th key={s} className={`equipe-${equipeDe(s) === 0 ? 'a' : 'b'}`}>
                        {noms[s]}
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {tours.map((tour, i) => (
                  <tr key={i}>
                    {tour.map((e, j) => (
                      <td key={j} className={e && `detail-mene__${e.action}`}>
                        {e && <LibelleEnchere enchere={e} />}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <section>
          <h3>Points</h3>
          <table className="detail-mene__points">
            <thead>
              <tr>
                <th />
                <th>Nous</th>
                <th>Eux</th>
              </tr>
            </thead>
            <tbody>
              <Ligne libelle="Plis remportés" points={r.plis_gagnes} equipe={equipe} />
              <Ligne libelle={r.capot !== undefined ? 'Points faits (capot)' : 'Points faits'} points={r.points_faits} equipe={equipe} />
            </tbody>
            <tbody>
              {lignesDecompte(r).map((l) => (
                <Ligne key={l.libelle} {...l} equipe={equipe} marques />
              ))}
            </tbody>
            <tfoot>
              <Ligne libelle="Marqués" points={r.points} equipe={equipe} marques />
            </tfoot>
          </table>
        </section>
      </div>
    </Modale>
  )
}
