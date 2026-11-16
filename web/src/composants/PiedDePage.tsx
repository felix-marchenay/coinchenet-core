// Liens classiques et non <Link> : ces pages sont du HTML statique, hors de l'application.
export function PiedDePage() {
  return (
    <footer className="pied">
      <a href="/confidentialite">Confidentialité</a>
      <a href="/cgu">Conditions d’utilisation</a>
      <a href="/cgu#mentions-legales">Mentions légales</a>
    </footer>
  )
}
