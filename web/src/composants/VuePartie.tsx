import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import type { Carte as TCarte, DonneesEnchere, Enchere, EtatTable, MessageChat, ResultatMene, VueMene } from '../api/types'
import { texteChat, TYPES_TABLE } from '../jeu/libelles'
import type { EtatPartie } from '../jeu/partie'
import { equipeDe, siegesEquipe, SIEGES } from '../jeu/sieges'
import { useStore } from '../store/store'
import { secondesRestantes, useMaintenant } from '../outils/temps'
import { Carte } from './Carte'
import { Chat } from './Chat'
import { Confettis, NombreAnime } from './Effets'
import { MaMain } from './MaMain'
import { Modale } from './Modale'
import { ModaleMene } from './ModaleMene'
import { PanneauEncheres } from './PanneauEncheres'
import { Scores } from './Scores'
import { LibelleContrat, Symbole } from './Symbole'
import { Tapis, type InfosPlace } from './Tapis'

// Un peu moins que la pause du serveur après un pli (COINCHE_DELAI_ENTRE_PLIS + COINCHE_DELAI_BOT).
const DEBUT_RAMASSE = 2000
const DUREE_PLI = 2550

/**
 * Le pli à montrer au centre. Un pli complet reste affiché un court instant, le temps de voir qui
 * l'emporte puis de le ramasser vers son gagnant, même si l'entame suivante est déjà jouée.
 */
function usePliAffiche(mene: VueMene | undefined) {
  const cle = mene ? `${mene.numero}-${mene.plis.length}` : ''
  const [etape, setEtape] = useState({ cle: '', fini: false })
  useEffect(() => {
    if (cle.endsWith('-0')) return
    const ramasse = setTimeout(() => setEtape({ cle, fini: false }), DEBUT_RAMASSE)
    const fin = setTimeout(() => setEtape({ cle, fini: true }), DUREE_PLI)
    return () => {
      clearTimeout(ramasse)
      clearTimeout(fin)
    }
  }, [cle])

  if (!mene) return { cartes: [], fini: true, pause: false }
  const dernier = mene.plis[mene.plis.length - 1]
  const courante = etape.cle === cle
  if (dernier && !(courante && etape.fini)) {
    return { cartes: dernier.cartes, gagnant: dernier.gagnant, ramasse: courante, fini: false, pause: true }
  }
  if (mene.pli_en_cours.cartes.length > 0) return { cartes: mene.pli_en_cours.cartes, fini: false, pause: false }
  return { cartes: [], fini: true, pause: false }
}

/** Annonce passagère au centre du tapis : coinche, surcoinche, puis contrat retenu. */
function Surimpression({ table, mene }: { table: EtatTable; mene: VueMene | undefined }) {
  if (!mene) return null
  if (mene.phase === 'encheres') {
    const derniere = mene.encheres[mene.encheres.length - 1]
    if (derniere?.action !== 'coinche' && derniere?.action !== 'surcoinche') return null
    return (
      <div key={`${mene.numero}-${derniere.action}`} className={`flash flash--${derniere.action}`}>
        <strong>{derniere.action === 'coinche' ? 'Coinche !' : 'Surcoinche !'}</strong>
        <span>{nomDe(table, derniere.siege)}</span>
      </div>
    )
  }
  if (mene.phase !== 'jeu' || !mene.contrat || mene.plis.length > 0 || mene.pli_en_cours.cartes.length > 0) return null
  return (
    <div key={`${mene.numero}-contrat`} className="flash flash--contrat">
      <strong>
        <LibelleContrat contrat={mene.contrat} multiplicateur={mene.multiplicateur} />
      </strong>
      <span>pour {nomDe(table, mene.preneur)}</span>
    </div>
  )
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

/** Messages des autres arrivés depuis la dernière fermeture du panneau de discussion. */
function useNonLus(chat: MessageChat[], ouvert: boolean, moi: number) {
  const [dernierLu, setDernierLu] = useState(chat[chat.length - 1])
  // Le chat est tronqué au-delà d'une limite : on repère le dernier message lu, pas un nombre.
  const index = dernierLu ? chat.lastIndexOf(dernierLu) : -1
  const nonLus = ouvert || (dernierLu && index < 0) ? [] : chat.slice(index + 1).filter((m) => m.siege !== moi)
  return [nonLus, () => setDernierLu(chat[chat.length - 1])] as const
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
        <p className="resultat-mene__melange">Nouvelle donne…</p>
      </div>
    )
  }
  const preneurNous = equipeDe(r.preneur) === nous
  return (
    <div className={`resultat-mene ${r.reussi === preneurNous ? 'resultat-mene--gagne' : 'resultat-mene--perdu'}`}>
      <div className="resultat-mene__tampon">{r.reussi ? 'Réussi' : 'Chuté'}</div>
      <h3>
        {r.contrat && <LibelleContrat contrat={r.contrat} multiplicateur={r.multiplicateur} />}{' '}
        <span className="discret">par {nomDe(table, r.preneur)}</span>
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
    <>
      {victoire && <Confettis />}
      <Modale
        titre={moi === undefined ? `Victoire de l’équipe ${fin.gagnante === 0 ? 'A' : 'B'}` : victoire ? 'Victoire !' : 'Défaite'}
        className={moi === undefined ? '' : victoire ? 'modale--victoire' : 'modale--defaite'}
        actions={
          <>
            <Link to={`/partie/${table.table}`} className="bouton bouton--secondaire" onClick={() => oublierPartie()}>
              Revoir la partie
            </Link>
            {table.type !== 'privee' && (
              <button
                type="button"
                className="bouton bouton--secondaire"
                onClick={() => {
                  envoyer('file.rejoindre')
                  quitter('/')
                }}
              >
                {table.type === 'classee' ? 'Rejouer en classé' : 'Rejouer'}
              </button>
            )}
            <button type="button" className="bouton" onClick={() => quitter('/')}>
              Retour à l’accueil
            </button>
          </>
        }
      >
        <p className="fin__scores">
          <span className="fin__equipe">
            <small>Nous</small>
            {fin.scores[nous]}
          </span>
          <span className="fin__contre">–</span>
          <span className="fin__equipe">
            <small>Eux</small>
            {fin.scores[1 - nous]}
          </span>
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
    </>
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
                  <Carte carte={cj.carte} gagnante={cj.siege === pli.gagnant} />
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
  const [detail, setDetail] = useState<{ numero: number; resultat: ResultatMene }>()
  const [panneauOuvert, setPanneauOuvert] = useState(false)
  const maintenant = useMaintenant(500)

  const jeu = table.jeu
  const mene = jeu?.mene
  const moi = table.moi ?? 0
  const pli = usePliAffiche(mene)
  const [carteBloquee, bloquerCarte] = useEnvoi(`${mene?.numero}-${jeu?.main.length}`)
  const [enchereBloquee, bloquerEnchere] = useEnvoi(`${mene?.numero}-${mene?.encheres.length}`)

  const [nonLus, marquerLus] = useNonLus(chat, panneauOuvert, moi)
  const dernierMessage = nonLus[nonLus.length - 1]
  const basculerPanneau = (ouvert: boolean) => {
    marquerLus()
    setPanneauOuvert(ouvert)
  }

  const monSiege = table.sieges[moi]
  const enCours = table.statut === 'en_cours'
  const monTour = enCours && !pli.pause && mene?.tour === moi && mene.phase !== 'terminee'
  const restant = monTour ? secondesRestantes(table.echeance, maintenant, table.options.delai_action) : undefined

  // Le pli affiché au centre ne rejoint le tas qu'une fois ramassé.
  const plisRamasses = mene?.plis.slice(0, pli.pause && !pli.ramasse ? -1 : undefined) ?? []
  // Un seul joueur par équipe tient le tas : moi, et l'adversaire de droite.
  const tientLeTas = (s: number) => s === moi || s === (moi + 3) % 4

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
      aLaMain: enCours && !pli.pause && mene?.phase !== 'terminee' && mene?.tour === s,
      echeance: table.echeance,
      delai: table.options.delai_action,
      enchere: mene?.phase === 'encheres' ? derniereEnchere(mene.encheres, s) : undefined,
      belote,
      nbCartes: mene?.nb_cartes[s],
      plis:
        mene && mene.phase !== 'encheres' && tientLeTas(s)
          ? plisRamasses.filter((p) => equipeDe(p.gagnant) === equipeDe(s)).length
          : undefined,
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
        <LibelleContrat contrat={mene.contrat} multiplicateur={mene.multiplicateur} />{' '}
        <span className="discret">par {nomDe(table, mene.preneur)}</span>
      </>
    )
  } else if (mene?.phase === 'encheres') {
    annonce = <span className="discret">Enchères</span>
  }

  const aParler = monTour && mene?.phase === 'encheres' && !!mene.options_enchere
  const centre = aParler ? (
    <div className="tapis__encheres">
      <div className={`partie__a-vous ${restant !== undefined && restant <= 5 ? 'partie__a-vous--urgent' : ''}`}>
        À vous de parler
        {restant !== undefined && <strong> · {restant} s</strong>}
      </div>
      <PanneauEncheres options={mene.options_enchere!} onEncherir={encherir} desactive={enchereBloquee} />
    </div>
  ) : mene?.phase === 'terminee' && pli.fini ? (
      <ResultatDeMene table={table} />
    ) : !mene && enCours ? (
      <div className="resultat-mene resultat-mene__melange">Distribution des cartes…</div>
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
          <Link to="/" className="partie__accueil mobile-seul" aria-label="Accueil">
            <Symbole couleur="pique" />
          </Link>
          <span className={`badge badge--${table.type} hors-mobile`}>{TYPES_TABLE[table.type]}</span>
          {mene && <span className="partie__mene">Mène {mene.numero}</span>}
          {jeu && (
            <button
              type="button"
              className="mini-scores mobile-seul"
              onClick={() => basculerPanneau(true)}
              aria-label="Scores et historique"
            >
              {[equipeDe(moi), (1 - equipeDe(moi)) as 0 | 1].map((e, i) => (
                <span key={e} className={`mini-scores__equipe mini-scores__equipe--${e === 0 ? 'a' : 'b'}`}>
                  <small>{i === 0 ? 'Nous' : 'Eux'}</small>
                  <strong>
                    <NombreAnime valeur={jeu.scores[e]} />
                  </strong>
                </span>
              ))}
              <small className="mini-scores__objectif">/ {table.options.regles.objectif}</small>
            </button>
          )}
          <span className="partie__bandeau-actions">
            {mene && mene.plis.length > 0 && (
              <button type="button" className="lien-bouton" onClick={() => setDernierPliOuvert(true)}>
                Dernier pli
              </button>
            )}
            {enCours && (
              <button type="button" className="lien-bouton lien-bouton--danger hors-mobile" onClick={() => setAbandon(true)}>
                Abandonner
              </button>
            )}
            <button
              type="button"
              className="partie__ouvrir mobile-seul"
              onClick={() => basculerPanneau(true)}
              aria-label={nonLus.length > 0 ? `Discussion, ${nonLus.length} non lus` : 'Discussion et menu'}
            >
              <span aria-hidden="true">☰</span>
              {nonLus.length > 0 && <span className="partie__non-lus">{nonLus.length}</span>}
            </button>
          </span>
        </div>

        {dernierMessage && (
          <button
            key={nonLus.length}
            type="button"
            className="partie__message mobile-seul"
            onClick={() => basculerPanneau(true)}
          >
            <strong className={`equipe-${equipeDe(dernierMessage.siege) === 0 ? 'a' : 'b'}`}>{dernierMessage.pseudo}</strong>{' '}
            {texteChat(dernierMessage)}
          </button>
        )}

        {monSiege?.statut === 'absent' && (
          <div className="alerte">
            Vous avez laissé passer le délai plusieurs fois : le bot joue pour vous.
            <button type="button" className="bouton bouton--petit" onClick={() => envoyer('partie.present')}>
              Je reprends la main
            </button>
          </div>
        )}

        <Tapis
          bas={moi}
          places={places}
          pli={pli.cartes}
          gagnantPli={pli.gagnant}
          ramasse={pli.ramasse}
          centre={centre}
          annonce={annonce}
          surimpression={<Surimpression table={table} mene={mene} />}
        />

        <div className="partie__joueur">
          {monTour && mene?.phase === 'jeu' && (
            <div className={`partie__a-vous ${restant !== undefined && restant <= 5 ? 'partie__a-vous--urgent' : ''}`}>
              À vous de jouer
              {restant !== undefined && <strong> · {restant} s</strong>}
            </div>
          )}
          {jeu && (
            <MaMain
              key={mene?.numero ?? 0}
              main={jeu.main}
              atout={mene?.phase === 'encheres' ? undefined : mene?.contrat?.atout}
              jouables={mene?.phase === 'jeu' && !pli.pause ? mene.cartes_jouables : undefined}
              onJouer={jouer}
              desactive={carteBloquee}
            />
          )}
        </div>
      </div>

      {panneauOuvert && <div className="partie__voile mobile-seul" onClick={() => basculerPanneau(false)} />}
      <aside className={`partie__cote ${panneauOuvert ? 'partie__cote--ouvert' : ''}`}>
        <div className="partie__cote-entete mobile-seul">
          <span className={`badge badge--${table.type}`}>{TYPES_TABLE[table.type]}</span>
          {mene && <span>Mène {mene.numero}</span>}
          <button type="button" className="partie__fermer" onClick={() => basculerPanneau(false)} aria-label="Fermer">
            ✕
          </button>
        </div>
        {jeu && (
          <Scores
            scores={jeu.scores}
            objectif={table.options.regles.objectif}
            historique={jeu.historique}
            equipe={equipeDe(moi)}
            noms={noms}
            onDetail={(numero, resultat) => setDetail({ numero, resultat })}
          />
        )}
        <Chat
          messages={chat}
          onEnvoyer={table.statut !== 'terminee' ? (m) => envoyer('partie.chat', m) : undefined}
        />
        <div className="partie__cote-actions mobile-seul">
          <Link to="/" className="bouton bouton--secondaire bouton--petit">
            Accueil
          </Link>
          {enCours && (
            <button
              type="button"
              className="bouton bouton--danger bouton--petit"
              onClick={() => {
                basculerPanneau(false)
                setAbandon(true)
              }}
            >
              Abandonner
            </button>
          )}
        </div>
      </aside>

      {table.statut === 'terminee' && !pli.pause && <FinDePartie table={table} />}
      {dernierPliOuvert && <ModaleDernierPli table={table} onFermer={() => setDernierPliOuvert(false)} />}
      {detail && (
        <ModaleMene
          {...detail}
          equipe={equipeDe(moi)}
          noms={SIEGES.map((s) => nomDe(table, s))}
          onFermer={() => setDetail(undefined)}
        />
      )}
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
