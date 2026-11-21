import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { api, ErreurApi } from '../api/rest'
import type { PageClassement } from '../api/types'
import { ELO_PAR_DEFAUT, useStore } from '../store/store'

const TAILLE = 50

export function Palmares() {
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const moi = useStore((s) => s.moi)
  const regles = useStore((s) => s.regles)
  const navigate = useNavigate()
  const [classement, setClassement] = useState<PageClassement>()
  const [recherche, setRecherche] = useState('')
  const [erreur, setErreur] = useState<string>()

  useEffect(() => {
    let actif = true
    api.classement(page, TAILLE).then(
      (c) => actif && setClassement(c),
      (e) => actif && setErreur((e as Error).message),
    )
    return () => {
      actif = false
    }
  }, [page])

  const chercher = async (e: FormEvent) => {
    e.preventDefault()
    if (!recherche.trim()) return
    try {
      const j = await api.chercherJoueur(recherche.trim())
      navigate(`/profil/${j.id}`)
    } catch (err) {
      setErreur(err instanceof ErreurApi && err.statut === 404 ? `Aucun joueur nommé « ${recherche.trim()} ».` : (err as Error).message)
    }
  }

  const pages = classement ? Math.max(1, Math.ceil(classement.total / TAILLE)) : 1

  return (
    <div className="page">
      <div className="titre-page">
        <h1>Palmarès</h1>
        <form className="ligne-formulaire" onSubmit={chercher}>
          <input value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Pseudo exact" aria-label="Chercher un joueur" />
          <button type="submit" className="bouton bouton--secondaire">
            Chercher
          </button>
        </form>
      </div>
      <p className="discret">
        Classement ELO des parties classées. Un joueur y entre après {(regles?.elo ?? ELO_PAR_DEFAUT).seuil_classement} parties classées.
      </p>
      {erreur && <p className="erreur">{erreur}</p>}
      {classement && classement.lignes.length === 0 && <p>Personne n’est encore classé.</p>}
      {classement && classement.lignes.length > 0 && (
        <div className="carte-panneau carte-panneau--tableau">
          <table className="tableau tableau--classement">
            <thead>
              <tr>
                <th>Rang</th>
                <th>Joueur</th>
                <th>ELO</th>
                <th>Parties</th>
                <th>Victoires</th>
              </tr>
            </thead>
            <tbody>
              {classement.lignes.map((l) => (
                <tr key={l.id} className={l.id === moi?.id ? 'tableau__moi' : ''}>
                  <td className="tableau__rang">{l.rang <= 3 ? ['🥇', '🥈', '🥉'][l.rang - 1] : l.rang}</td>
                  <td>
                    <Link to={`/profil/${l.id}`}>{l.pseudo}</Link>
                  </td>
                  <td>
                    <strong>{l.elo}</strong>
                  </td>
                  <td>{l.nb_parties}</td>
                  <td>{l.nb_parties ? Math.round((l.nb_victoires / l.nb_parties) * 100) : 0} %</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <div className="pagination">
          <button type="button" className="bouton bouton--secondaire bouton--petit" disabled={page <= 1} onClick={() => setParams({ page: String(page - 1) })}>
            ← Précédente
          </button>
          <span>
            Page {page} / {pages}
          </span>
          <button
            type="button"
            className="bouton bouton--secondaire bouton--petit"
            disabled={page >= pages}
            onClick={() => setParams({ page: String(page + 1) })}
          >
            Suivante →
          </button>
        </div>
      )}
    </div>
  )
}
