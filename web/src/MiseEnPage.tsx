import { useEffect } from 'react'
import { Outlet, useLocation, useNavigate, useSearchParams } from 'react-router'
import { BandeauConnexion, Entete } from './composants/Entete'
import { InvitationsDuo } from './composants/InvitationsDuo'
import { ModaleProposition } from './composants/ModaleProposition'
import { ModalePseudo } from './composants/ModalePseudo'
import { Notifications } from './composants/Notifications'
import { PiedDePage } from './composants/PiedDePage'
import { useStore } from './store/store'

export function MiseEnPage() {
  const redirection = useStore((s) => s.redirection)
  const nouveauJoueur = useStore((s) => s.nouveauJoueur)
  const moi = useStore((s) => s.moi)
  const navigate = useNavigate()
  const location = useLocation()
  const [params, setParams] = useSearchParams()

  useEffect(() => {
    const s = useStore.getState()
    void s.chargerSession()
    void s.chargerRegles()
  }, [])

  useEffect(() => {
    if (!redirection) return
    useStore.getState().consommerRedirection()
    if (location.pathname !== redirection) navigate(redirection)
  }, [redirection, navigate, location.pathname])

  // Fermer son dernier onglet fait quitter la file et annule les invitations de duo.
  const attente = useStore((s) => s.file.statut === 'en_file' || !!s.proposition || !!s.invitationEnvoyee)
  useEffect(() => {
    if (!attente) return
    const avertir = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', avertir)
    return () => window.removeEventListener('beforeunload', avertir)
  }, [attente])

  // Première connexion OAuth : le serveur ajoute ?nouveau=1 pour proposer de choisir un pseudo.
  useEffect(() => {
    if (params.get('nouveau') !== '1') return
    useStore.getState().marquerNouveauJoueur(true)
    params.delete('nouveau')
    setParams(params, { replace: true })
  }, [params, setParams])

  return (
    <>
      <Entete />
      <BandeauConnexion />
      <main className={location.pathname === '/jeu' ? 'principal principal--jeu' : 'principal'}>
        <Outlet />
      </main>
      {location.pathname !== '/jeu' && <PiedDePage />}
      <Notifications />
      <InvitationsDuo />
      <ModaleProposition />
      {nouveauJoueur && moi && (
        <ModalePseudo
          titre="Bienvenue !"
          introduction={`Nous vous avons attribué le pseudo « ${moi.pseudo} ». Vous pouvez le garder ou en choisir un autre.`}
          onFermer={() => useStore.getState().marquerNouveauJoueur(false)}
        />
      )}
    </>
  )
}
