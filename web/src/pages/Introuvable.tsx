import { Link } from 'react-router'

export function Introuvable() {
  return (
    <div className="page page--etroite centre">
      <h1>Page introuvable</h1>
      <p>Cette carte n’est pas dans le paquet.</p>
      <Link to="/" className="bouton">
        Retour à l’accueil
      </Link>
    </div>
  )
}
