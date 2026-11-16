import type { JoueurTable } from '../api/types'
import { useStore } from '../store/store'
import { secondesRestantes, useMaintenant } from '../outils/temps'
import { Modale } from './Modale'

function Equipe({ nom, joueurs, moi }: { nom: string; joueurs: JoueurTable[]; moi?: string }) {
  const moyenne = Math.round(joueurs.reduce((t, j) => t + j.elo, 0) / joueurs.length)
  return (
    <div className="proposition__equipe">
      <h3>
        {nom} <small>ELO moyen {moyenne}</small>
      </h3>
      {joueurs.map((j) => (
        <div key={j.id} className={j.id === moi ? 'proposition__moi' : ''}>
          {j.pseudo} <small>{j.elo}</small>
        </div>
      ))}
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
  const accepter = () => {
    if (envoyer('file.accepter', { proposition: proposition.proposition })) {
      useStore.setState({ proposition: { ...proposition, jaiAccepte: true } })
    }
  }
  const refuser = () => envoyer('file.refuser', { proposition: proposition.proposition })

  return (
    <Modale
      titre="Partie classée trouvée !"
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
