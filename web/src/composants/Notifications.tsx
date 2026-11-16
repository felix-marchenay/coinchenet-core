import { useStore } from '../store/store'

export function Notifications() {
  const notifications = useStore((s) => s.notifications)
  const fermer = useStore((s) => s.fermerNotification)
  return (
    <div className="notifications" aria-live="polite">
      {notifications.map((n) => (
        <div key={n.id} className={`notification notification--${n.genre}`} role="status">
          <span>{n.texte}</span>
          <button type="button" className="notification__fermer" onClick={() => fermer(n.id)} aria-label="Fermer">
            ×
          </button>
        </div>
      ))}
    </div>
  )
}
