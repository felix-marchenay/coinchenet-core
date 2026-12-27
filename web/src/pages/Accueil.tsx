import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../api/rest'
import type { LigneClassement, Options, ResumePartie } from '../api/types'
import { Carte } from '../composants/Carte'
import { TopFlopAccueil } from '../composants/Exploits'
import { LignePartie } from '../composants/LignePartie'
import { DECOMPTES, DISTRIBUTIONS, libelleDelai } from '../jeu/libelles'
import { ELO_PAR_DEFAUT, useStore } from '../store/store'
import { duree, secondesRestantes, useMaintenant } from '../outils/temps'

const EVENTAIL = ['9-coeur', 'V-coeur', 'A-pique', '10-carreau', 'R-trefle'] as const

const OPTIONS_PAR_DEFAUT: Options = {
  regles: { objectif: 1000, decompte: 'faits-et-contrat', distribution: 'traditionnelle' },
  delai_action: 30,
}

function PartieClassee() {
  const file = useStore((s) => s.file)
  const invitation = useStore((s) => s.invitationEnvoyee)
  const partie = useStore((s) => s.partie)
  const envoyer = useStore((s) => s.envoyer)
  const regles = useStore((s) => s.regles)
  const [pseudo, setPseudo] = useState('')
  const maintenant = useMaintenant(1000)
  const aUneTable = !!partie && partie.table.statut !== 'terminee'

  const inviter = (e: FormEvent) => {
    e.preventDefault()
    if (pseudo.trim() && envoyer('duo.inviter', { pseudo: pseudo.trim() })) setPseudo('')
  }

  const classees = regles?.classees ?? { ...OPTIONS_PAR_DEFAUT, regles: { ...OPTIONS_PAR_DEFAUT.regles, distribution: 'aleatoire' } }

  return (
    <section className="carte-panneau">
      <h2>Partie classée</h2>
      <p className="discret">
        Quatre joueurs de niveau proche, équipes équilibrées. {classees.regles.objectif} points, distribution aléatoire,{' '}
        {classees.delai_action} s par action. Seules ces parties comptent pour l’ELO.
      </p>
      <p className="discret">
        Personne en ligne ? Un bot rejoint votre table toutes les 5 s : la partie part au plus tard 15 s après votre arrivée.
        Elle compte pour l’ELO si chaque équipe a au moins un humain.
      </p>
      {file.statut === 'en_file' ? (
        <div className="recherche">
          <span className="pastille pastille--pulse" />
          <div>
            <strong>Recherche d’une partie…</strong>
            <div className="discret">
              {file.mode === 'duo' ? `En duo avec ${file.partenaire?.pseudo ?? 'votre partenaire'}` : 'En solo'} ·{' '}
              {duree((maintenant - Date.parse(file.depuis)) / 1000)}
            </div>
          </div>
          <button type="button" className="bouton bouton--secondaire" onClick={() => envoyer('file.quitter')}>
            Quitter la file
          </button>
        </div>
      ) : aUneTable ? (
        <p className="alerte">Terminez ou quittez votre table pour jouer en classé.</p>
      ) : (
        <>
          <button type="button" className="bouton bouton--grand" onClick={() => envoyer('file.rejoindre')}>
            Jouer en solo
          </button>
          <form className="ligne-formulaire" onSubmit={inviter}>
            <input
              value={pseudo}
              onChange={(e) => setPseudo(e.target.value)}
              placeholder="Pseudo de votre partenaire"
              aria-label="Pseudo du partenaire"
              maxLength={20}
            />
            <button type="submit" className="bouton bouton--secondaire" disabled={!pseudo.trim()}>
              Inviter en duo
            </button>
          </form>
          {invitation && (
            <p className="discret">
              Invitation envoyée à <strong>{invitation.a.pseudo}</strong>, en attente de sa réponse (
              {secondesRestantes(invitation.expire_le, maintenant)} s).
            </p>
          )}
        </>
      )}
    </section>
  )
}

function TablePrivee() {
  const creerTable = useStore((s) => s.creerTable)
  const notifier = useStore((s) => s.notifier)
  const regles = useStore((s) => s.regles)
  const navigate = useNavigate()
  const [options, setOptions] = useState<Options>(() => regles?.defaut ?? OPTIONS_PAR_DEFAUT)
  const [code, setCode] = useState('')
  const [envoi, setEnvoi] = useState(false)

  const objectifs: number[] = []
  const bornes = regles?.objectif ?? { min: 500, max: 3000, pas: 500 }
  for (let o = bornes.min; o <= bornes.max; o += bornes.pas) objectifs.push(o)

  const creer = async (e: FormEvent) => {
    e.preventDefault()
    setEnvoi(true)
    try {
      await creerTable(options)
    } catch (err) {
      notifier('erreur', (err as Error).message)
    } finally {
      setEnvoi(false)
    }
  }

  const rejoindre = (e: FormEvent) => {
    e.preventDefault()
    const c = code.trim().toUpperCase()
    if (c) navigate(`/salon/${c}`)
  }

  const regle = (champ: keyof Options['regles'], valeur: string | number) =>
    setOptions((o) => ({ ...o, regles: { ...o.regles, [champ]: valeur } }))

  return (
    <section className="carte-panneau">
      <h2>Entre amis</h2>
      <p className="discret">Une table privée, vos règles, un code à partager. Les sièges vides peuvent être tenus par des bots.</p>
      <form className="formulaire formulaire--grille" onSubmit={creer}>
        <label className="champ">
          <span>Objectif</span>
          <select value={options.regles.objectif} onChange={(e) => regle('objectif', Number(e.target.value))}>
            {objectifs.map((o) => (
              <option key={o} value={o}>
                {o} points
              </option>
            ))}
          </select>
        </label>
        <label className="champ">
          <span>Décompte</span>
          <select value={options.regles.decompte} onChange={(e) => regle('decompte', e.target.value)}>
            {(regles?.decomptes ?? (['faits-et-contrat', 'contrat-seul'] as const)).map((d) => (
              <option key={d} value={d}>
                {DECOMPTES[d]}
              </option>
            ))}
          </select>
        </label>
        <label className="champ">
          <span>Distribution</span>
          <select value={options.regles.distribution} onChange={(e) => regle('distribution', e.target.value)}>
            {(regles?.distributions ?? (['traditionnelle', 'aleatoire'] as const)).map((d) => (
              <option key={d} value={d}>
                {DISTRIBUTIONS[d]}
              </option>
            ))}
          </select>
        </label>
        <label className="champ">
          <span>Temps de réflexion</span>
          <select value={options.delai_action} onChange={(e) => setOptions((o) => ({ ...o, delai_action: Number(e.target.value) }))}>
            {(regles?.delais_action ?? [0, 15, 30, 60]).map((d) => (
              <option key={d} value={d}>
                {libelleDelai(d)}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="bouton bouton--grand formulaire__pleine-largeur" disabled={envoi}>
          Créer la table
        </button>
      </form>
      <form className="ligne-formulaire" onSubmit={rejoindre}>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Code de la table (ex. K7M2QX)"
          aria-label="Code de la table"
          maxLength={6}
          className="majuscules"
        />
        <button type="submit" className="bouton bouton--secondaire" disabled={code.trim().length < 6}>
          Rejoindre
        </button>
      </form>
    </section>
  )
}

function MesDernieresParties({ id }: { id: string }) {
  const [parties, setParties] = useState<ResumePartie[]>()
  useEffect(() => {
    api.partiesDuJoueur(id, undefined, 5).then(
      (r) => setParties(r.parties),
      () => setParties([]),
    )
  }, [id])
  if (!parties) return null
  return (
    <section className="carte-panneau">
      <h2>Mes dernières parties</h2>
      {parties.length === 0 ? (
        <p className="discret">Aucune partie terminée pour l’instant.</p>
      ) : (
        <ul className="liste-parties">
          {parties.map((p) => (
            <LignePartie key={p.id} partie={p} joueur={id} />
          ))}
        </ul>
      )}
      <Link to={`/profil/${id}`}>Tout mon historique →</Link>
    </section>
  )
}

function TeteDuClassement() {
  const regles = useStore((s) => s.regles)
  const [lignes, setLignes] = useState<LigneClassement[]>()
  useEffect(() => {
    api.classement(1, 10).then(
      (c) => setLignes(c.lignes),
      () => setLignes([]),
    )
  }, [])
  return (
    <section className="carte-panneau">
      <h2>Meilleurs joueurs</h2>
      {lignes?.length === 0 && <p className="discret">Le palmarès se remplit dès {(regles?.elo ?? ELO_PAR_DEFAUT).seuil_classement} parties classées jouées.</p>}
      <ol className="mini-classement">
        {lignes?.map((l) => (
          <li key={l.id}>
            <span className="mini-classement__rang">{l.rang}</span>
            <Link to={`/profil/${l.id}`}>{l.pseudo}</Link>
            <strong>{l.elo}</strong>
          </li>
        ))}
      </ol>
      <Link to="/palmares">Palmarès complet →</Link>
    </section>
  )
}

export function Accueil() {
  const moi = useStore((s) => s.moi)
  const sessionChargee = useStore((s) => s.sessionChargee)
  const partie = useStore((s) => s.partie)
  const regles = useStore((s) => s.regles)
  const enCours = partie && partie.table.statut !== 'terminee'

  if (!sessionChargee) return <div className="page centre discret">Chargement…</div>

  if (!moi) {
    return (
      <div className="page">
        <section className="accueil__hero">
          <div className="accueil__eventail" aria-hidden="true" style={{ '--n': EVENTAIL.length } as CSSProperties}>
            {EVENTAIL.map((c, i) => (
              <Carte key={c} carte={c} style={{ '--i': i } as CSSProperties} />
            ))}
          </div>
          <h1>La coinche en ligne</h1>
          <p>
            Enchères, coinche et surcoinche, belote et capot : jouez en partie classée contre des joueurs de votre niveau, ou
            entre amis avec vos propres règles.
          </p>
          <div className="accueil__cta">
            <Link to="/connexion" className="bouton bouton--grand">
              Jouer maintenant
            </Link>
            <Link to="/aide" className="bouton bouton--grand bouton--secondaire">
              Les règles
            </Link>
          </div>
        </section>
        <div className="grille grille--2">
          <TopFlopAccueil />
          <TeteDuClassement />
          <section className="carte-panneau">
            <h2>Comment ça marche ?</h2>
            <ul className="liste-points">
              <li>
                <strong>Partie classée</strong> : seul ou avec un partenaire, la file vous trouve trois joueurs de niveau proche.
              </li>
              <li>
                <strong>Table privée</strong> : créez une table, partagez le code, complétez avec des bots si besoin.
              </li>
              <li>
                <strong>Replay</strong> : revoyez chaque partie coup par coup, mains comprises.
              </li>
            </ul>
          </section>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      {enCours && (
        <div className="alerte alerte--action">
          {partie.table.statut === 'attente' ? 'Vous êtes assis à une table privée.' : 'Vous avez une partie en cours.'}
          <Link to="/jeu" className="bouton bouton--petit">
            {partie.table.statut === 'attente' ? 'Retourner à la table' : 'Reprendre la partie'}
          </Link>
        </div>
      )}
      <div className="grille grille--accueil">
        <div className="pile">
          <PartieClassee />
          <TablePrivee />
        </div>
        <div className="pile">
          <section className="carte-panneau profil-resume">
            <h2>{moi.pseudo}</h2>
            <div className="chiffres">
              <div>
                <strong>{moi.elo}</strong>
                <span>ELO</span>
              </div>
              <div>
                <strong>{moi.rang ? `#${moi.rang}` : '–'}</strong>
                <span>{moi.provisoire ? 'Provisoire' : 'Rang'}</span>
              </div>
              <div>
                <strong>{moi.nb_parties}</strong>
                <span>Classées</span>
              </div>
            </div>
            {moi.provisoire && (
              <p className="discret">
                Encore {Math.max(0, (regles?.elo ?? ELO_PAR_DEFAUT).seuil_classement - moi.nb_parties)} parties classées pour entrer au palmarès.
              </p>
            )}
          </section>
          <MesDernieresParties id={moi.id} />
          <TopFlopAccueil />
          <TeteDuClassement />
        </div>
      </div>
    </div>
  )
}
