import { Link } from 'react-router'
import { ELO_PAR_DEFAUT, useStore } from '../store/store'

export function Aide() {
  const regles = useStore((s) => s.regles)
  const elo = regles?.elo ?? ELO_PAR_DEFAUT
  return (
    <div className="page page--etroite texte">
      <h1>Règles de la coinche</h1>
      <p>
        Quatre joueurs, deux équipes de deux. Les partenaires sont face à face et l’on joue dans le sens des aiguilles
        d’une montre. Le jeu compte 32 cartes ; chaque joueur en reçoit 8, distribuées 3-2-3.
      </p>

      <h2>Les enchères</h2>
      <ul>
        <li>On annonce un contrat de 80 à 160 par paliers de 10, un <strong>capot</strong> (tous les plis, 250) ou une <strong>générale</strong> (tous les plis par le seul preneur, 500).</li>
        <li>L’atout est une couleur (♥ ♦ ♣ ♠), <strong>sans-atout</strong> ou <strong>tout-atout</strong>.</li>
        <li>Chaque annonce doit dépasser la précédente. On peut reparler après avoir passé, et surenchérir sur son partenaire.</li>
        <li>Les enchères s’arrêtent après trois passes consécutives. Si tout le monde passe, on redistribue.</li>
        <li><strong>Coinche</strong> : un adversaire du preneur peut coincher à son tour de parole ; le contrat compte double et les enchères sont closes. L’équipe preneuse peut alors <strong>surcoincher</strong> (×4).</li>
      </ul>

      <h2>Le jeu de la carte</h2>
      <ul>
        <li>Il faut fournir la couleur demandée.</li>
        <li>À l’atout, il faut monter si on le peut, même sur son partenaire.</li>
        <li>Sans la couleur demandée, il faut couper si le pli est à l’adversaire, et surcouper si un adversaire a déjà coupé (sinon sous-couper). Si votre partenaire est maître, vous pouvez vous défausser.</li>
        <li>En tout-atout, chaque couleur se joue comme l’atout ; en sans-atout, on fournit sans obligation de monter.</li>
        <li>Ordre à l’atout : V 9 A 10 R D 8 7. Hors atout : A 10 R D V 9 8 7.</li>
      </ul>
      <p className="discret">Le jeu ne vous laisse poser que les cartes autorisées : elles sont mises en avant quand c’est à vous.</p>

      <h2>Le décompte</h2>
      <ul>
        <li>Une mène vaut 162 points (152 de cartes + 10 de « dix de der »), 250 si une équipe fait tous les plis.</li>
        <li>Le roi et la dame d’atout dans la même main donnent la <strong>belote</strong> (+20), annoncée automatiquement. Pas de belote en sans-atout ni en tout-atout.</li>
        <li>Le contrat est réussi si le preneur atteint sa valeur <strong>et</strong> fait plus de points que la défense (belote comprise).</li>
        <li>Réussi : le preneur marque ses points + le contrat (ou 160 + contrat × multiplicateur s’il est coinché). Chuté : la défense marque 160 + contrat × multiplicateur.</li>
        <li>La partie s’arrête à la fin de la mène où une équipe atteint l’objectif.</li>
      </ul>

      <h2>Parties classées et ELO</h2>
      <ul>
        <li>Seules les parties classées comptent. Chacun démarre à {elo.initial} d’ELO.</li>
        <li>Vous entrez au palmarès après {elo.seuil_classement} parties classées.</li>
        <li>
          Faute d’adversaires, un bot rejoint votre table toutes les 5 s jusqu’à la compléter. La partie compte pour l’ELO si
          chaque équipe a au moins un humain ; un bot vaut {elo.initial} dans la moyenne de son équipe.
        </li>
        <li>Chaque action doit être jouée dans le temps imparti ; après deux dépassements d’affilée, un bot joue pour vous jusqu’à votre retour.</li>
        <li>Un joueur déconnecté a 3 minutes pour revenir, sinon son équipe perd par forfait. Abandonner coûte une pénalité de {elo.penalite_abandon} points d’ELO ; votre partenaire, lui, ne perd rien.</li>
      </ul>

      <h2>Tables privées</h2>
      <p>
        Choisissez l’objectif, le mode de décompte, la distribution et le temps de réflexion, puis partagez le code de la table.
        Le créateur peut placer des bots, exclure des joueurs et lance la partie quand les quatre sièges sont occupés. Les
        tables privées ne comptent pas pour l’ELO. Chaque bot appartient à une famille, des prudents Kerfoule aux casse-cou
        Narvaloche, qui décide de sa façon de jouer ; le créateur choisit la famille en l’ajoutant, ou la laisse au hasard.
      </p>
      <p>
        <Link to="/" className="bouton">
          Jouer
        </Link>
      </p>
    </div>
  )
}
