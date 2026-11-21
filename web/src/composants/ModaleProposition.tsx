import type { JoueurTable } from '../api/types'
import { ELO_PAR_DEFAUT, useStore } from '../store/store'
import { secondesRestantes, useMaintenant } from '../outils/temps'
import { Modale } from './Modale'

interface PropsEquipe {
  nom: string
  joueurs: (JoueurTable | null)[]
  moi?: string
  classee: boolean
}

function Equipe({ nom, joueurs, moi, classee }: PropsEquipe) {
  const eloBot = useStore((s) => s.regles?.elo ?? ELO_PAR_DEFAUT).initial
  const moyenne = Math.round(joueurs.reduce((t, j) => t + (j?.elo ?? eloBot), 0) / joueurs.length)
  return (
    <div className="proposition__equipe">
      <h3>
        {nom} {classee && <small>ELO moyen {moyenne}</small>}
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
  const classee = proposition.type === 'classee'
  const accepter = () => {
    if (envoyer('file.accepter', { proposition: proposition.proposition })) {
      useStore.setState({ proposition: { ...proposition, jaiAccepte: true } })
    }
  }
  const refuser = () => envoyer('file.refuser', { proposition: proposition.proposition })

  return (
    <Modale
      titre={classee ? 'Partie classée trouvée !' : 'Partie trouvée !'}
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
        <Equipe nom="Équipe A" joueurs={proposition.equipe_a} moi={moi?.id} classee={classee} />
        <span className="proposition__vs">contre</span>
        <Equipe nom="Équipe B" joueurs={proposition.equipe_b} moi={moi?.id} classee={classee} />
      </div>
      {avecBots && (
        <p className="discret centre">
          Pas assez de joueurs en ligne : des bots complètent la table.{' '}
          {classee ? 'Chaque équipe a un humain : la partie compte pour l’ELO.' : 'Sans humain en face, cette partie ne compte pas pour l’ELO.'}
        </p>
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
