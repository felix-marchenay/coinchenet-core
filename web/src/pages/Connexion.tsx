import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import { api, ErreurApi, urlConnexionFournisseur } from '../api/rest'
import { ERREURS_CONNEXION, NOMS_FOURNISSEURS } from '../jeu/libelles'
import { useStore } from '../store/store'

export function Connexion() {
  const [params] = useSearchParams()
  const moi = useStore((s) => s.moi)
  const connexionDev = useStore((s) => s.connexionDev)
  const [fournisseurs, setFournisseurs] = useState<string[]>()
  const [pseudo, setPseudo] = useState('')
  const [erreur, setErreur] = useState(() => ERREURS_CONNEXION[params.get('erreur') ?? ''])
  const retour = params.get('retour') ?? '/'

  useEffect(() => {
    api.fournisseurs().then(
      (r) => setFournisseurs(r.fournisseurs),
      () => setErreur('Serveur injoignable pour le moment.'),
    )
  }, [])

  if (moi) return <Navigate to={retour.startsWith('/') ? retour : '/'} replace />

  const validerDev = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await connexionDev(pseudo.trim())
    } catch (err) {
      setErreur(err instanceof ErreurApi ? err.message : 'Connexion impossible.')
    }
  }

  const externes = fournisseurs?.filter((f) => f !== 'dev') ?? []
  return (
    <div className="page page--etroite">
      <div className="carte-panneau connexion">
        <h1>Se connecter</h1>
        <p className="discret">Un compte suffit pour jouer en classé, créer des tables entre amis et suivre votre progression.</p>
        {erreur && <p className="erreur">{erreur}</p>}
        {fournisseurs === undefined && !erreur && <p className="discret">Chargement…</p>}
        <div className="connexion__fournisseurs">
          {externes.map((f) => (
            <a key={f} className={`bouton bouton--grand bouton--${f}`} href={urlConnexionFournisseur(f, retour)}>
              Continuer avec {NOMS_FOURNISSEURS[f] ?? f}
            </a>
          ))}
        </div>
        {fournisseurs?.includes('dev') && (
          <form className={`formulaire ${externes.length > 0 ? 'connexion__dev' : ''}`} onSubmit={validerDev}>
            <p className="discret">Connexion de développement : choisissez simplement un pseudo.</p>
            <label className="champ">
              <span>Pseudo</span>
              <input value={pseudo} onChange={(e) => setPseudo(e.target.value)} minLength={3} maxLength={20} required autoFocus />
            </label>
            <button type="submit" className="bouton">
              Entrer
            </button>
          </form>
        )}
        {fournisseurs?.length === 0 && <p>Aucun moyen de connexion n’est configuré sur ce serveur.</p>}
      </div>
    </div>
  )
}
