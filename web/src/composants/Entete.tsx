import { Link, NavLink } from 'react-router'
import { useStore } from '../store/store'
import { duree, useMaintenant } from '../outils/temps'
import { Symbole } from './Symbole'

function IndicateurFile() {
  const file = useStore((s) => s.file)
  const envoyer = useStore((s) => s.envoyer)
  const maintenant = useMaintenant(1000)
  if (file.statut !== 'en_file') return null
  return (
    <div className="entete__file">
      <span className="pastille pastille--pulse" />
      En file {file.mode === 'duo' ? `avec ${file.partenaire?.pseudo ?? 'votre partenaire'} ` : ''}
      <strong>{duree((maintenant - Date.parse(file.depuis)) / 1000)}</strong>
      <button type="button" className="lien-bouton" onClick={() => envoyer('file.quitter')}>
        Quitter
      </button>
    </div>
  )
}

export function Entete() {
  const moi = useStore((s) => s.moi)
  const connexion = useStore((s) => s.connexion)
  const partie = useStore((s) => s.partie)
  const enJeu = partie && partie.table.statut !== 'terminee'

  return (
    <header className="entete">
      <Link to="/" className="entete__logo">
        <span className="entete__pique" aria-hidden="true">
          <Symbole couleur="pique" />
        </span>
        Coinchenet
      </Link>
      <nav className="entete__nav">
        <NavLink to="/" end>
          Jouer
        </NavLink>
        {enJeu && (
          <NavLink to="/jeu" className="entete__en-cours">
            {partie.table.statut === 'attente' ? 'Ma table' : 'Partie en cours'}
          </NavLink>
        )}
        <NavLink to="/palmares">Palmarès</NavLink>
        <NavLink to="/top-flop">Top / Flop</NavLink>
        <NavLink to="/aide">Règles</NavLink>
      </nav>
      <IndicateurFile />
      <div className="entete__compte">
        {moi ? (
          <>
            <span
              className={`pastille pastille--${connexion}`}
              title={connexion === 'en_ligne' ? 'Connecté au serveur' : 'Connexion au serveur…'}
            />
            <Link to={`/profil/${moi.id}`} className="entete__moi">
              <span className="entete__pseudo">{moi.pseudo}</span>
              <span className="entete__elo">{moi.elo}</span>
            </Link>
          </>
        ) : (
          <Link to="/connexion" className="bouton bouton--petit">
            Se connecter
          </Link>
        )}
      </div>
    </header>
  )
}

export function BandeauConnexion() {
  const moi = useStore((s) => s.moi)
  const connexion = useStore((s) => s.connexion)
  if (!moi || connexion !== 'connexion') return null
  return <div className="bandeau-connexion">Connexion au serveur de jeu…</div>
}
