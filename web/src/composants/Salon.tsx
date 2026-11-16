import { useEffect, useState } from 'react'
import type { EtatSiege, ProfilBot } from '../api/types'
import type { EtatPartie } from '../jeu/partie'
import { DECOMPTES, DISTRIBUTIONS, libelleDelai, nomEquipe } from '../jeu/libelles'
import { equipeDe, position, SIEGES } from '../jeu/sieges'
import { useStore } from '../store/store'
import { Chat } from './Chat'
import { Modale } from './Modale'

function Siege({
  siege,
  occupant,
  moi,
  createur,
  jeSuisCreateur,
}: {
  siege: number
  occupant: EtatSiege | null
  moi?: number
  createur?: string
  jeSuisCreateur: boolean
}) {
  const envoyer = useStore((s) => s.envoyer)
  const bots = useStore((s) => s.bots)
  const [exclusion, setExclusion] = useState(false)
  const [choixBot, setChoixBot] = useState(false)
  const equipe = equipeDe(siege)
  const profil = occupant?.bot ? bots?.find((b) => b.id === occupant.profil) : undefined

  const ajouterBot = (choisi?: ProfilBot) => {
    envoyer('table.bot', choisi ? { siege, profil: choisi.id } : { siege })
    setChoixBot(false)
  }

  return (
    <div className={`salon__siege place--equipe-${equipe === 0 ? 'a' : 'b'} ${occupant ? '' : 'salon__siege--libre'}`}>
      <div className="salon__equipe">{nomEquipe(equipe)}</div>
      {occupant ? (
        <>
          <div className="place__avatar">{occupant.bot ? '🤖' : (occupant.joueur?.pseudo.charAt(0).toUpperCase() ?? '?')}</div>
          <div className="place__pseudo">
            {occupant.joueur?.pseudo ?? 'Joueur'}
            {occupant.joueur?.id === createur && !occupant.bot && <span title="Créateur de la table"> 👑</span>}
            {siege === moi && <span className="discret"> (vous)</span>}
          </div>
          {occupant.bot ? (
            profil && (
              <div className="discret" title={profil.description}>
                Bot {profil.style}
              </div>
            )
          ) : (
            <div className="discret">{occupant.joueur?.elo} ELO</div>
          )}
          {occupant.statut === 'deconnecte' && <span className="badge badge--deconnecte">Déconnecté</span>}
          {jeSuisCreateur && siege !== moi && (
            <button
              type="button"
              className="lien-bouton"
              onClick={() => (occupant.bot ? envoyer('table.liberer', { siege }) : setExclusion(true))}
            >
              {occupant.bot ? 'Retirer le bot' : 'Exclure'}
            </button>
          )}
        </>
      ) : (
        <>
          <div className="place__avatar place__avatar--vide">?</div>
          <div className="discret">Siège libre</div>
          <div className="salon__actions-siege">
            <button type="button" className="bouton bouton--petit bouton--secondaire" onClick={() => envoyer('table.siege', { siege })}>
              M’asseoir ici
            </button>
            {jeSuisCreateur && (
              <button type="button" className="bouton bouton--petit" onClick={() => (bots?.length ? setChoixBot(true) : ajouterBot())}>
                Ajouter un bot
              </button>
            )}
          </div>
        </>
      )}
      {choixBot && bots && (
        <Modale
          titre="Choisir une famille de bots"
          onFermer={() => setChoixBot(false)}
          actions={
            <button type="button" className="bouton bouton--secondaire" onClick={() => setChoixBot(false)}>
              Annuler
            </button>
          }
        >
          <p className="discret">La famille décide de la façon de jouer ; le prénom est tiré au hasard.</p>
          <ul className="choix-bots">
            <li>
              <button type="button" className="choix-bots__profil" onClick={() => ajouterBot()}>
                <span className="choix-bots__nom">🎲 Au hasard</span>
                <span className="choix-bots__description">Un membre de n’importe quelle famille.</span>
              </button>
            </li>
            {bots.map((b) => (
              <li key={b.id}>
                <button type="button" className="choix-bots__profil" onClick={() => ajouterBot(b)}>
                  <span className="choix-bots__nom">
                    🤖 Les {b.famille} <span className="badge">{b.style}</span>
                  </span>
                  <span className="choix-bots__description">{b.description}</span>
                </button>
              </li>
            ))}
          </ul>
        </Modale>
      )}
      {exclusion && (
        <Modale
          titre="Exclure ce joueur ?"
          onFermer={() => setExclusion(false)}
          actions={
            <>
              <button type="button" className="bouton bouton--secondaire" onClick={() => setExclusion(false)}>
                Annuler
              </button>
              <button
                type="button"
                className="bouton bouton--danger"
                onClick={() => {
                  envoyer('table.liberer', { siege })
                  setExclusion(false)
                }}
              >
                Exclure
              </button>
            </>
          }
        >
          <p>{occupant?.joueur?.pseudo} ne pourra plus revenir à cette table.</p>
        </Modale>
      )}
    </div>
  )
}

export function Salon({ partie }: { partie: EtatPartie }) {
  const { table, chat } = partie
  const moi = useStore((s) => s.moi)
  const envoyer = useStore((s) => s.envoyer)
  const notifier = useStore((s) => s.notifier)
  const chargerBots = useStore((s) => s.chargerBots)
  const jeSuisCreateur = !!moi && table.createur === moi.id
  const complet = table.sieges.every((s) => s !== null)
  const lien = `${window.location.origin}/salon/${table.code ?? ''}`
  const bas = table.moi ?? 0

  useEffect(() => {
    void chargerBots()
  }, [chargerBots])

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(lien)
      notifier('succes', 'Lien copié : envoyez-le à vos amis.')
    } catch {
      notifier('info', lien)
    }
  }

  return (
    <div className="salon">
      <div className="salon__principal">
        <div className="salon__entete">
          <div>
            <h1>Table privée</h1>
            <p className="discret">
              {table.options.regles.objectif} points · {DECOMPTES[table.options.regles.decompte]} · Distribution{' '}
              {DISTRIBUTIONS[table.options.regles.distribution].toLowerCase()} · {libelleDelai(table.options.delai_action)}
            </p>
          </div>
          <div className="salon__code">
            <span className="discret">Code de la table</span>
            <strong>{table.code}</strong>
            <button type="button" className="bouton bouton--petit bouton--secondaire" onClick={copier}>
              Copier le lien d’invitation
            </button>
          </div>
        </div>

        <div className="salon__table">
          {SIEGES.map((s) => (
            <div key={s} className={`salon__emplacement salon__emplacement--${position(s, bas)}`}>
              <Siege siege={s} occupant={table.sieges[s] ?? null} moi={table.moi} createur={table.createur} jeSuisCreateur={jeSuisCreateur} />
            </div>
          ))}
          <div className="salon__tapis">
            <p>Les partenaires sont face à face.</p>
            {jeSuisCreateur ? (
              <button type="button" className="bouton bouton--grand" disabled={!complet} onClick={() => envoyer('table.lancer')}>
                {complet ? 'Lancer la partie' : 'En attente de 4 joueurs'}
              </button>
            ) : (
              <p className="discret">Le créateur lancera la partie quand les quatre sièges seront occupés.</p>
            )}
          </div>
        </div>

        <div className="salon__pied">
          <button type="button" className="bouton bouton--secondaire" onClick={() => envoyer('table.quitter')}>
            Quitter la table
          </button>
          {jeSuisCreateur && <span className="discret">Complétez les sièges vides avec des bots pour jouer à moins de quatre.</span>}
        </div>
      </div>
      <Chat messages={chat} libre onEnvoyer={(m) => envoyer('partie.chat', m)} />
    </div>
  )
}
