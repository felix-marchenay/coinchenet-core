import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { Salon } from '../composants/Salon'
import { VuePartie } from '../composants/VuePartie'
import { useStore } from '../store/store'

export function Jeu() {
  const moi = useStore((s) => s.moi)
  const sessionChargee = useStore((s) => s.sessionChargee)
  const partie = useStore((s) => s.partie)
  const connexion = useStore((s) => s.connexion)
  const navigate = useNavigate()
  const avaitUnePartie = useRef(false)
  const [patience, setPatience] = useState(true)

  useEffect(() => {
    if (partie) avaitUnePartie.current = true
    else if (avaitUnePartie.current) navigate('/')
  }, [partie, navigate])

  // Après une connexion, le serveur envoie l'état de la table : on lui laisse un instant.
  useEffect(() => {
    if (connexion !== 'en_ligne') return
    const id = setTimeout(() => setPatience(false), 2000)
    return () => clearTimeout(id)
  }, [connexion])

  if (sessionChargee && !moi) return <Navigate to="/connexion?retour=/jeu" replace />

  if (!partie) {
    return (
      <div className="page page--etroite centre">
        {patience || connexion !== 'en_ligne' ? (
          <p className="discret">Chargement de la table…</p>
        ) : (
          <>
            <h1>Aucune table</h1>
            <p>Vous n’êtes assis à aucune table pour l’instant.</p>
            <Link to="/" className="bouton">
              Trouver une partie
            </Link>
          </>
        )}
      </div>
    )
  }

  return partie.table.statut === 'attente' ? <Salon partie={partie} /> : <VuePartie partie={partie} />
}
