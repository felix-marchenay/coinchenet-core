import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import type { Carte as TCarte, DonneesEnchere, Enchere, EtatTable, VueMene } from '../api/types'
import type { EtatPartie } from '../jeu/partie'
import { libelleContrat } from '../jeu/libelles'
import { equipeDe, siegesEquipe, SIEGES } from '../jeu/sieges'
import { useStore } from '../store/store'
import { secondesRestantes, useMaintenant } from '../outils/temps'
import { Carte } from './Carte'
import { Chat } from './Chat'
import { MaMain } from './MaMain'
import { Modale } from './Modale'
import { PanneauEncheres } from './PanneauEncheres'
import { Scores } from './Scores'
import { Tapis, type InfosPlace } from './Tapis'

const DUREE_PLI = 1600

/** Le pli à montrer au centre : le pli en cours, ou le dernier pli complet pendant un court instant. */
function usePliAffiche(mene: VueMene | undefined) {
  const cle = mene ? `${mene.numero}-${mene.plis.length}` : ''
  const [cleMasquee, setCleMasquee] = useState('')
  useEffect(() => {
    if (!cle.endsWith('-0')) {
      const id = setTimeout(() => setCleMasquee(cle), DUREE_PLI)
      return () => clearTimeout(id)
    }
  }, [cle])

  if (!mene) return { cartes: [], fini: true }
  if (mene.pli_en_cours.cartes.length > 0) return { cartes: mene.pli_en_cours.cartes, fini: false }
  const dernier = mene.plis[mene.plis.length - 1]
  if (dernier && cleMasquee !== cle) return { cartes: dernier.cartes, gagnant: dernier.gagnant, fini: false }
  return { cartes: [], fini: true }
}

/** Bloque une action le temps que le serveur réponde, pour éviter les doubles clics. */
function useEnvoi(etape: string) {
  const [envoi, setEnvoi] = useState<{ etape: string; a: number }>()
  const maintenant = useMaintenant(500)
  const bloque = !!envoi && envoi.etape === etape && maintenant - envoi.a < 2500
  return [bloque, () => setEnvoi({ etape, a: Date.now() })] as const
}

function derniereEnchere(encheres: Enchere[], siege: number): Enchere | undefined {
  for (let i = encheres.length - 1; i >= 0; i--) {
    if (encheres[i]!.siege === siege) return encheres[i]
  }
  return undefined
}

function nomDe(table: EtatTable, siege: number | undefined): string {
  if (siege === undefined) return '?'
  return table.sieges[siege]?.joueur?.pseudo ?? `Siège ${siege + 1}`
}

function ResultatDeMene({ table }: { table: EtatTable }) {
  const r = table.jeu?.mene?.resultat
  if (!r) return null
  const moi = table.moi ?? 0
  const nous = equipeDe(moi)
  const eux = (1 - nous) as 0 | 1
  if (r.redistribuee) {
    return (
      <div className="resultat-mene">
        <h3>Tout le monde a passé</h3>
        <p>Nouvelle donne…</p>
      </div>
    )
  }
  const preneurNous = equipeDe(r.preneur) === nous
  return (
    <div className={`resultat-mene ${r.reussi === preneurNous ? 'resultat-mene--gagne' : 'resultat-mene--perdu'}`}>
      <h3>
        {r.contrat && libelleContrat(r.contrat, r.multiplicateur)} par {nomDe(table, r.preneur)} :{' '}
        {r.reussi ? 'réussi' : 'chuté'}
      </h3>
      <table>
        <thead>
          <tr>
            <th />
            <th>Nous</th>
            <th>Eux</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Plis</td>
            <td>{r.plis_gagnes[nous]}</td>
            <td>{r.plis_gagnes[eux]}</td>
          </tr>
          <tr>
            <td>Points faits</td>
            <td>{r.points_faits[nous]}</td>
            <td>{r.points_faits[eux]}</td>
          </tr>
          <tr className="resultat-mene__total">
            <td>Marqués</td>
            <td>+{r.points[nous]}</td>
            <td>+{r.points[eux]}</td>
          </tr>
        </tbody>
      </table>
      {r.belote !== undefined && <p>Belote pour {r.belote === nous ? 'nous' : 'eux'} (+20)</p>}
      {r.capot !== undefined && <p>Capot {r.capot === nous ? 'pour nous' : 'pour eux'} !</p>}
    </div>
  )
}

function FinDePartie({ table }: { table: EtatTable }) {
  const navigate = useNavigate()
  const oublierPartie = useStore((s) => s.oublierPartie)
  const envoyer = useStore((s) => s.envoyer)
  const fin = table.fin
  if (!fin) return null
  const moi = table.moi
  const victoire = moi !== undefined && equipeDe(moi) === fin.gagnante
  const nous = moi !== undefined ? equipeDe(moi) : 0
  const pseudos = new Map(table.sieges.map((s) => [s?.joueur?.id, s?.joueur?.pseudo]))

  const quitter = (vers: string) => {
    oublierPartie()
    navigate(vers)
  }

  return (
    <Modale
      titre={moi === undefined ? `Victoire de l’équipe ${fin.gagnante === 0 ? 'A' : 'B'}` : victoire ? 'Victoire !' : 'Défaite'}
      actions={
        <>
          <Link to={`/partie/${table.table}`} className="bouton bouton--secondaire" onClick={() => oublierPartie()}>
            Revoir la partie
          </Link>
          {table.type === 'classee' && (
            <button
              type="button"
              className="bouton bouton--secondaire"
              onClick={() => {
                envoyer('file.rejoindre')
                quitter('/')
              }}
            >
              Rejouer en classé
            </button>
          )}
          <button type="button" className="bouton" onClick={() => quitter('/')}>
            Retour à l’accueil
          </button>
        </>
      }
    >
      <p className="fin__scores">
        <span>Nous {fin.scores[nous]}</span> — <span>Eux {fin.scores[1 - nous]}</span>
      </p>
      {fin.cause === 'forfait' && <p className="centre discret">Partie terminée par forfait.</p>}
      {fin.elo && fin.elo.length > 0 && (
        <table className="tableau">
          <thead>
            <tr>
              <th>Joueur</th>
              <th>ELO</th>
              <th>Variation</th>
            </tr>
          </thead>
          <tbody>
            {fin.elo.map((v) => (
              <tr key={v.joueur}>
                <td>{pseudos.get(v.joueur) ?? '?'}</td>
                <td>
                  {v.avant} → <strong>{v.apres}</strong>
                </td>
                <td className={v.delta >= 0 ? 'positif' : 'negatif'}>{v.delta >= 0 ? `+${v.delta}` : v.delta}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Modale>
  )
}

/** Seul le dernier pli ramassé peut être consulté, comme autour d'une vraie table. */
function ModaleDernierPli({ table, onFermer }: { table: EtatTable; onFermer: () => void }) {
  const plis = table.jeu?.mene?.plis ?? []
  const pli = plis[plis.length - 1]
  return (
    <Modale titre="Dernier pli" onFermer={onFermer}>
      {pli ? (
        <>
          <ol className="liste-plis">
            <li>
              {pli.cartes.map((cj) => (
                <div key={cj.carte} className="liste-plis__carte">
                  <Carte carte={cj.carte} taille="petite" gagnante={cj.siege === pli.gagnant} />
                  <small>{nomDe(table, cj.siege)}</small>
                </div>
              ))}
            </li>
          </ol>
          <p className="discret">
            Pli {plis.length} sur 8, remporté par {nomDe(table, pli.gagnant)}.
          </p>
        </>
      ) : (
        <p>Aucun pli ramassé pour l’instant.</p>
      )}
    </Modale>
  )
}

export function VuePartie({ partie }: { partie: EtatPartie }) {
  const { table, chat } = partie
  const envoyer = useStore((s) => s.envoyer)
  const [abandon, setAbandon] = useState(false)
  const [dernierPliOuvert, setDernierPliOuvert] = useState(false)
  const maintenant = useMaintenant(500)

  const jeu = table.jeu
  const mene = jeu?.mene
  const moi = table.moi ?? 0
  const pli = usePliAffiche(mene)
  const [carteBloquee, bloquerCarte] = useEnvoi(`${mene?.numero}-${jeu?.main.length}`)
  const [enchereBloquee, bloquerEnchere] = useEnvoi(`${mene?.numero}-${mene?.encheres.length}`)

  const monSiege = table.sieges[moi]
  const enCours = table.statut === 'en_cours'
  const monTour = enCours && mene?.tour === moi && mene.phase !== 'terminee'
  const restant = monTour ? secondesRestantes(table.echeance, maintenant) : undefined

  const places: (InfosPlace | null)[] = SIEGES.map((s) => {
    const o = table.sieges[s]
    if (!o) return null
    const belote = mene?.belote === s && mene.belote_jouees > 0 ? (mene.belote_jouees === 1 ? 'belote' : 'rebelote') : undefined
    return {
      pseudo: o.joueur?.pseudo ?? 'Bot',
      elo: o.joueur?.elo,
      bot: o.bot,
      statut: o.statut,
      retourAvant: o.retour_avant,
      donneur: mene?.donneur === s,
      preneur: mene?.phase !== 'encheres' && mene?.preneur === s,
      aLaMain: enCours && mene?.phase !== 'terminee' && mene?.tour === s,
      echeance: table.echeance,
      enchere: mene?.phase === 'encheres' ? derniereEnchere(mene.encheres, s) : undefined,
      belote,
      nbCartes: mene?.nb_cartes[s],
      moi: s === moi,
    }
  })

  const jouer = (carte: TCarte) => {
    if (envoyer('partie.jouer', { carte })) bloquerCarte()
  }
  const encherir = (e: DonneesEnchere) => {
    if (envoyer('partie.encherir', e)) bloquerEnchere()
  }

  let annonce = null
  if (mene?.contrat) {
    annonce = (
      <>
        {libelleContrat(mene.contrat, mene.multiplicateur)} <span className="discret">par {nomDe(table, mene.preneur)}</span>
      </>
    )
  } else if (mene?.phase === 'encheres') {
    annonce = <span className="discret">Enchères</span>
  }

  const aParler = monTour && mene?.phase === 'encheres' && !!mene.options_enchere
  const centre = aParler ? (
    <div className="tapis__encheres">
      <div className="partie__a-vous">
        À vous de parler
        {restant !== undefined && <strong className={restant <= 5 ? 'negatif' : ''}> · {restant} s</strong>}
      </div>
      <PanneauEncheres options={mene.options_enchere!} onEncherir={encherir} desactive={enchereBloquee} />
    </div>
  ) : mene?.phase === 'terminee' && pli.fini ? (
      <ResultatDeMene table={table} />
    ) : !mene && enCours ? (
      <div className="resultat-mene">Distribution des cartes…</div>
    ) : undefined

  const noms: [string, string] = [0, 1].map((e) =>
    siegesEquipe(e as 0 | 1)
      .map((s) => nomDe(table, s))
      .join(' & '),
  ) as [string, string]

  return (
    <div className="partie">
      <div className="partie__principal">
        <div className="partie__bandeau">
          <span className={`badge badge--${table.type}`}>{table.type === 'classee' ? 'Classée' : 'Privée'}</span>
          {mene && <span>Mène {mene.numero}</span>}
          <span className="partie__bandeau-actions">
            {mene && mene.plis.length > 0 && (
              <button type="button" className="lien-bouton" onClick={() => setDernierPliOuvert(true)}>
                Dernier pli
              </button>
            )}
            {enCours && (
              <button type="button" className="lien-bouton lien-bouton--danger" onClick={() => setAbandon(true)}>
                Abandonner
              </button>
            )}
          </span>
        </div>

        {monSiege?.statut === 'absent' && (
          <div className="alerte">
            Vous avez laissé passer le délai plusieurs fois : le bot joue pour vous.
            <button type="button" className="bouton bouton--petit" onClick={() => envoyer('partie.present')}>
              Je reprends la main
            </button>
          </div>
        )}

        <Tapis bas={moi} places={places} pli={pli.cartes} gagnantPli={pli.gagnant} centre={centre} annonce={annonce} />

        <div className="partie__joueur">
          {monTour && mene?.phase === 'jeu' && (
            <div className="partie__a-vous">
              À vous de jouer
              {restant !== undefined && <strong className={restant <= 5 ? 'negatif' : ''}> · {restant} s</strong>}
            </div>
          )}
          {jeu && (
            <MaMain
              main={jeu.main}
              atout={mene?.phase === 'encheres' ? undefined : mene?.contrat?.atout}
              jouables={mene?.phase === 'jeu' ? mene.cartes_jouables : undefined}
              onJouer={jouer}
              desactive={carteBloquee}
            />
          )}
        </div>
      </div>

      <aside className="partie__cote">
        {jeu && (
          <Scores
            scores={jeu.scores}
            objectif={table.options.regles.objectif}
            historique={jeu.historique}
            equipe={equipeDe(moi)}
            noms={noms}
          />
        )}
        <Chat
          messages={chat}
          libre={table.type === 'privee'}
          onEnvoyer={table.statut !== 'terminee' ? (m) => envoyer('partie.chat', m) : undefined}
        />
      </aside>

      {table.statut === 'terminee' && <FinDePartie table={table} />}
      {dernierPliOuvert && <ModaleDernierPli table={table} onFermer={() => setDernierPliOuvert(false)} />}
      {abandon && (
        <Modale
          titre="Abandonner la partie ?"
          onFermer={() => setAbandon(false)}
          actions={
            <>
              <button type="button" className="bouton bouton--secondaire" onClick={() => setAbandon(false)}>
                Continuer à jouer
              </button>
              <button
                type="button"
                className="bouton bouton--danger"
                onClick={() => {
                  envoyer('partie.abandonner')
                  setAbandon(false)
                }}
              >
                Abandonner
              </button>
            </>
          }
        >
          {table.type === 'classee' ? (
            <p>
              Votre équipe perd immédiatement par forfait et vous subissez une pénalité de{' '}
              {useStore.getState().regles?.elo.penalite_abandon ?? 15} points d’ELO en plus de la défaite. Votre partenaire ne
              perd pas d’ELO.
            </p>
          ) : (
            <p>Un bot reprend votre place et termine la partie avec les autres joueurs.</p>
          )}
        </Modale>
      )}
    </div>
  )
}
