import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { api, ErreurApi } from '../api/rest'
import type { Joueur, PointElo, ResumePartie } from '../api/types'
import { GraphiqueElo } from '../composants/GraphiqueElo'
import { LignePartie } from '../composants/LignePartie'
import { ModalePseudo } from '../composants/ModalePseudo'
import { ELO_PAR_DEFAUT, useStore } from '../store/store'
import { dateLisible } from '../outils/temps'

export function Profil() {
  const { id = '' } = useParams()
  return <ProfilJoueur key={id} id={id} />
}

function ProfilJoueur({ id }: { id: string }) {
  const moi = useStore((s) => s.moi)
  const regles = useStore((s) => s.regles)
  const deconnexion = useStore((s) => s.deconnexion)
  const navigate = useNavigate()
  const [joueur, setJoueur] = useState<Joueur>()
  const [erreur, setErreur] = useState<string>()
  const [points, setPoints] = useState<PointElo[]>()
  const [parties, setParties] = useState<ResumePartie[]>([])
  const [suivant, setSuivant] = useState<string>()
  const [renommage, setRenommage] = useState(false)
  const estMoi = moi?.id === id

  useEffect(() => {
    let actif = true
    api.joueur(id).then(
      (j) => actif && setJoueur(j),
      (e) => actif && setErreur(e instanceof ErreurApi && e.statut === 404 ? 'Ce joueur n’existe pas.' : (e as Error).message),
    )
    api.evolutionElo(id).then(
      (r) => actif && setPoints(r.points),
      () => actif && setPoints([]),
    )
    api.partiesDuJoueur(id).then(
      (r) => {
        if (!actif) return
        setParties(r.parties)
        setSuivant(r.suivant)
      },
      () => undefined,
    )
    return () => {
      actif = false
    }
  }, [id])

  // Mon pseudo a pu changer depuis cette page.
  const affiche = estMoi && joueur && moi ? { ...joueur, pseudo: moi.pseudo } : joueur

  const plus = async () => {
    const r = await api.partiesDuJoueur(id, suivant)
    setParties((p) => [...p, ...r.parties])
    setSuivant(r.suivant)
  }

  if (erreur) return <div className="page page--etroite centre"><h1>Profil</h1><p className="erreur">{erreur}</p></div>
  if (!affiche) return <div className="page centre discret">Chargement…</div>

  const seuil = (regles?.elo ?? ELO_PAR_DEFAUT).seuil_classement
  const taux = affiche.nb_parties > 0 ? Math.round((affiche.nb_victoires / affiche.nb_parties) * 100) : undefined

  return (
    <div className="page">
      <section className="carte-panneau profil">
        <div className="profil__entete">
          <div className="place__avatar place__avatar--grand">{affiche.pseudo.charAt(0).toUpperCase()}</div>
          <div>
            <h1>{affiche.pseudo}</h1>
            <p className="discret">Inscrit le {dateLisible(affiche.cree_le)}</p>
          </div>
          {estMoi && (
            <div className="profil__actions">
              <button type="button" className="bouton bouton--secondaire bouton--petit" onClick={() => setRenommage(true)}>
                Changer de pseudo
              </button>
              <button
                type="button"
                className="bouton bouton--secondaire bouton--petit"
                onClick={() => void deconnexion().then(() => navigate('/'))}
              >
                Se déconnecter
              </button>
            </div>
          )}
        </div>
        <div className="chiffres">
          <div>
            <strong>{affiche.elo}</strong>
            <span>ELO</span>
          </div>
          <div>
            <strong>{affiche.elo_max}</strong>
            <span>Record</span>
          </div>
          <div>
            <strong>{affiche.rang ? `#${affiche.rang}` : '–'}</strong>
            <span>{affiche.provisoire ? `Provisoire (${affiche.nb_parties}/${seuil})` : 'Rang'}</span>
          </div>
          <div>
            <strong>{affiche.nb_parties}</strong>
            <span>Parties classées</span>
          </div>
          <div>
            <strong>{taux !== undefined ? `${taux} %` : '–'}</strong>
            <span>Victoires</span>
          </div>
        </div>
      </section>

      <section className="carte-panneau">
        <h2>Évolution de l’ELO</h2>
        {points ? <GraphiqueElo points={points} initial={regles?.elo.initial ?? 1200} /> : <p className="discret">Chargement…</p>}
      </section>

      <section className="carte-panneau">
        <h2>Historique</h2>
        {parties.length === 0 ? (
          <p className="discret">Aucune partie terminée.</p>
        ) : (
          <ul className="liste-parties">
            {parties.map((p) => (
              <LignePartie key={p.id} partie={p} joueur={id} />
            ))}
          </ul>
        )}
        {suivant && (
          <button type="button" className="bouton bouton--secondaire" onClick={() => void plus()}>
            Parties plus anciennes
          </button>
        )}
      </section>
      {renommage && <ModalePseudo onFermer={() => setRenommage(false)} />}
    </div>
  )
}
