import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { MessageChat } from '../api/types'
import { MESSAGES_PREDEFINIS, texteChat } from '../jeu/libelles'
import { equipeDe } from '../jeu/sieges'

interface Props {
  messages: MessageChat[]
  libre: boolean
  onEnvoyer?: (m: { texte: string } | { message: string }) => void
}

export function Chat({ messages, libre, onEnvoyer }: Props) {
  const [texte, setTexte] = useState('')
  const fin = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fin.current?.scrollIntoView({ block: 'nearest' })
  }, [messages.length])

  const envoyer = (e: FormEvent) => {
    e.preventDefault()
    const t = texte.trim()
    if (!t || !onEnvoyer) return
    onEnvoyer({ texte: t })
    setTexte('')
  }

  return (
    <section className="panneau chat">
      <h3 className="panneau__titre">Discussion</h3>
      <div className="chat__messages">
        {messages.length === 0 && <p className="discret">Aucun message.</p>}
        {messages.map((m, i) => (
          <div key={i} className="chat__message">
            <strong className={`equipe-${equipeDe(m.siege) === 0 ? 'a' : 'b'}`}>{m.pseudo}</strong>{' '}
            <span className={m.message ? 'chat__predefini' : ''}>{texteChat(m)}</span>
          </div>
        ))}
        <div ref={fin} />
      </div>
      {onEnvoyer && (
        <>
          <div className="chat__rapides">
            {Object.entries(MESSAGES_PREDEFINIS).map(([code, libelle]) => (
              <button key={code} type="button" className="jeton" onClick={() => onEnvoyer({ message: code })}>
                {libelle}
              </button>
            ))}
          </div>
          {libre ? (
            <form className="chat__saisie" onSubmit={envoyer}>
              <input
                value={texte}
                onChange={(e) => setTexte(e.target.value)}
                maxLength={500}
                placeholder="Votre message…"
                aria-label="Message"
              />
              <button type="submit" className="bouton bouton--petit" disabled={!texte.trim()}>
                Envoyer
              </button>
            </form>
          ) : (
            <p className="discret">Entre joueurs de la file, seuls les messages prédéfinis sont autorisés.</p>
          )}
        </>
      )}
    </section>
  )
}
