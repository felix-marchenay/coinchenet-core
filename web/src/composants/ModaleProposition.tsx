import type { JoueurTable } from '../api/types'
import { useStore } from '../store/store'
import { secondesRestantes, useMaintenant } from '../outils/temps'
import { Modale } from './Modale'

function Equipe({ nom, joueurs, moi }: { nom: string; joueurs: (JoueurTable | null)[]; moi?: string }) {
  const humains = joueurs.filter((j) => j !== null)
  const moyenne = Math.round(humains.reduce((t, j) => t + j.elo, 0) / humains.length)
  return (
    <div className="proposition__equipe">
      <h3>
        {nom} {humains.length === joueurs.length && <small>ELO moyen {moyenne}</small>}
      </h3>
      {joueurs.map((j, i) =>
        j ? (
          <div key={j.id} className={j.id === moi ? 'proposition__moi' : ''}>
            {j.pseudo} <small>{j.elo}</small>
          </div>
        ) : (
          <div key={`bot-${i}`} className="discret">
            🤖 Bot
          </div>
        ),
      )}
    </div>
  )
}

export function ModaleProposition() {
  const proposition = useStore((s) => s.proposition)
  const moi = useStore((s) => s.moi)
  const envoyer = useStore((s) => s.envoyer)
  const maintenant = useMaintenant()
  if (!proposition) return null

  const restant = secondesRestantes(proposition.expire_le, maintenant) ?? 0
  const avecBots = [...proposition.equipe_a, ...proposition.equipe_b].some((j) => j === null)
  const accepter = () => {
    if (envoyer('file.accepter', { proposition: proposition.proposition })) {
      useStore.setState({ proposition: { ...proposition, jaiAccepte: true } })
    }
  }
  const refuser = () => envoyer('file.refuser', { proposition: proposition.proposition })

  return (
    <Modale
      titre={avecBots ? 'Partie trouvée !' : 'Partie classée trouvée !'}
      actions={
        proposition.jaiAccepte ? (
          <span className="discret">En attente des autres joueurs…</span>
        ) : (
          <>
            <button type="button" className="bouton bouton--secondaire" onClick={refuser}>
              Refuser
            </button>
            <button type="button" className="bouton" onClick={accepter} autoFocus>
              Accepter
            </button>
          </>
        )
      }
    >
      <div className="proposition">
        <Equipe nom="Équipe A" joueurs={proposition.equipe_a} moi={moi?.id} />
        <span className="proposition__vs">contre</span>
        <Equipe nom="Équipe B" joueurs={proposition.equipe_b} moi={moi?.id} />
      </div>
      {avecBots && (
        <p className="discret centre">Pas assez de joueurs en ligne : des bots complètent la table. Cette partie ne compte pas pour l’ELO.</p>
      )}
      <div className="jauge" aria-label={`${restant} secondes restantes`}>
        <div className="jauge__barre" style={{ width: `${Math.min(100, (restant / 15) * 100)}%` }} />
      </div>
      <p className="centre">
        {proposition.acceptes}/4 joueurs prêts · {restant} s pour répondre
      </p>
      <p className="discret centre">Refuser ou laisser passer le délai vous fait quitter la file.</p>
    </Modale>
  )
}
