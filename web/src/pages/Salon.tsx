import { useEffect, useRef } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useStore } from '../store/store'

/** Lien d'invitation /salon/CODE : rejoint la table puis bascule sur la page de jeu. */
export function RejoindreSalon() {
  const { code = '' } = useParams()
  const moi = useStore((s) => s.moi)
  const sessionChargee = useStore((s) => s.sessionChargee)
  const connexion = useStore((s) => s.connexion)
  const partie = useStore((s) => s.partie)
  const envoyer = useStore((s) => s.envoyer)
  const navigate = useNavigate()
  const tableAvant = useRef(partie?.table.table)
  const demande = useRef(false)

  useEffect(() => {
    if (connexion !== 'en_ligne' || demande.current) return
    demande.current = true
    envoyer('table.rejoindre', { code: code.toUpperCase() })
  }, [connexion, code, envoyer])

  useEffect(() => {
    if (partie && (partie.table.code === code.toUpperCase() || partie.table.table !== tableAvant.current)) {
      navigate('/jeu', { replace: true })
    }
  }, [partie, code, navigate])

  if (sessionChargee && !moi) return <Navigate to={`/connexion?retour=${encodeURIComponent(`/salon/${code}`)}`} replace />

  return (
    <div className="page page--etroite centre">
      <h1>Table {code.toUpperCase()}</h1>
      <p className="discret">Connexion à la table…</p>
      <p>
        <Link to="/">Retour à l’accueil</Link>
      </p>
    </div>
  )
}
