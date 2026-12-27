import { useState, type FormEvent } from 'react'
import { ErreurApi } from '../api/rest'
import { useStore } from '../store/store'
import { Modale } from './Modale'

const motif = /^[A-Za-z0-9_-]{3,20}$/

interface Props {
  titre?: string
  introduction?: string
  onFermer: () => void
}

export function ModalePseudo({ titre = 'Choisir mon pseudo', introduction, onFermer }: Props) {
  const moi = useStore((s) => s.moi)
  const renommer = useStore((s) => s.renommer)
  const notifier = useStore((s) => s.notifier)
  const [pseudo, setPseudo] = useState(moi?.pseudo ?? '')
  const [erreur, setErreur] = useState<string>()
  const [envoi, setEnvoi] = useState(false)

  const valider = async (e: FormEvent) => {
    e.preventDefault()
    const p = pseudo.trim()
    if (!motif.test(p)) {
      setErreur('De 3 à 20 caractères : lettres, chiffres, « _ » ou « - ».')
      return
    }
    if (p === moi?.pseudo) {
      onFermer()
      return
    }
    setEnvoi(true)
    try {
      await renommer(p)
      notifier('succes', `Vous jouez désormais sous le nom de ${p}.`)
      onFermer()
    } catch (err) {
      setErreur(err instanceof ErreurApi && err.code === 'pseudo_pris' ? 'Ce pseudo est déjà pris.' : (err as Error).message)
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <Modale titre={titre} onFermer={onFermer}>
      {introduction && <p>{introduction}</p>}
      <form onSubmit={valider} className="formulaire">
        <label className="champ">
          <span>Pseudo</span>
          <input value={pseudo} onChange={(e) => setPseudo(e.target.value)} maxLength={20} autoFocus />
        </label>
        {erreur && <p className="erreur">{erreur}</p>}
        <p className="discret">Il est visible des autres joueurs et dans le palmarès. Les autres joueurs l’utilisent pour vous inviter en duo.</p>
        <div className="modale__actions">
          <button type="button" className="bouton bouton--secondaire" onClick={onFermer}>
            Plus tard
          </button>
          <button type="submit" className="bouton" disabled={envoi}>
            Enregistrer
          </button>
        </div>
      </form>
    </Modale>
  )
}
