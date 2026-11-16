import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface Props {
  titre: string
  children: ReactNode
  actions?: ReactNode
  onFermer?: () => void
  large?: boolean
  className?: string
}

export function Modale({ titre, children, actions, onFermer, large, className = '' }: Props) {
  useEffect(() => {
    if (!onFermer) return
    const touche = (e: KeyboardEvent) => e.key === 'Escape' && onFermer()
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }, [onFermer])

  // Portail : un ancêtre transformé (survol d'un siège…) piégerait le position: fixed.
  return createPortal(
    <div className="modale__fond" onClick={onFermer}>
      <div
        className={`modale ${large ? 'modale--large' : ''} ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label={titre}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="modale__titre">{titre}</h2>
        <div className="modale__corps">{children}</div>
        {actions && <div className="modale__actions">{actions}</div>}
      </div>
    </div>,
    document.body,
  )
}
