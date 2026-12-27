import { useStore } from '../store/store'
import { secondesRestantes, useMaintenant } from '../outils/temps'

export function InvitationsDuo() {
  const invitations = useStore((s) => s.invitationsRecues)
  const envoyer = useStore((s) => s.envoyer)
  const maintenant = useMaintenant(1000)
  if (invitations.length === 0) return null

  const repondre = (invitation: string, accepte: boolean) => {
    if (envoyer('duo.repondre', { invitation, accepte })) {
      useStore.setState((s) => ({ invitationsRecues: s.invitationsRecues.filter((i) => i.invitation !== invitation) }))
    }
  }

  return (
    <div className="invitations">
      {invitations.map((i) => (
        <div key={i.invitation} className="invitation" role="alert">
          <div>
            <strong>{i.de.pseudo}</strong> <small>({i.de.elo})</small> vous invite à jouer en duo classé.
            <div className="discret">Expire dans {secondesRestantes(i.expire_le, maintenant)} s</div>
          </div>
          <div className="invitation__actions">
            <button type="button" className="bouton bouton--petit bouton--secondaire" onClick={() => repondre(i.invitation, false)}>
              Refuser
            </button>
            <button type="button" className="bouton bouton--petit" onClick={() => repondre(i.invitation, true)}>
              Accepter
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
