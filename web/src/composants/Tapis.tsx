import type { CSSProperties, ReactNode } from 'react'
import type { Carte as TCarte, CarteJouee, Enchere, StatutSiege } from '../api/types'
import { libelleEnchere, STATUTS_SIEGE } from '../jeu/libelles'
import { equipeDe, position, SIEGES } from '../jeu/sieges'
import { duree, secondesRestantes, useMaintenant } from '../outils/temps'
import { Carte } from './Carte'
import { LibelleEnchere } from './Symbole'

export interface InfosPlace {
  pseudo: string
  elo?: number
  bot: boolean
  statut?: StatutSiege
  retourAvant?: string
  donneur?: boolean
  preneur?: boolean
  aLaMain?: boolean
  echeance?: string
  /** Temps de réflexion total, pour la jauge du joueur qui a la main. */
  delai?: number
  enchere?: Enchere
  belote?: 'belote' | 'rebelote'
  nbCartes?: number
  /** Plis ramassés par son équipe, pour le joueur qui en tient le tas. */
  plis?: number
  /** Main visible (replay). */
  main?: TCarte[]
  moi?: boolean
}

interface Props {
  /** Siège affiché en bas. */
  bas: number
  places: (InfosPlace | null)[]
  pli: CarteJouee[]
  gagnantPli?: number
  /** Le pli part vers son gagnant. */
  ramasse?: boolean
  /** Contenu affiché au centre à la place du pli (résultat de mène…). */
  centre?: ReactNode
  /** Information sur le contrat, au-dessus du pli. */
  annonce?: ReactNode
  /** Effet passager affiché par-dessus le tapis (annonce du contrat, coinche…). */
  surimpression?: ReactNode
}

/** Légère inclinaison propre à chaque carte, stable d'un rendu à l'autre. */
function inclinaison(carte: string): number {
  let h = 0
  for (const c of carte) h = (h * 31 + c.charCodeAt(0)) % 997
  return (h % 13) - 6
}

function TasDePlis({ nombre }: { nombre: number }) {
  const libelle = `${nombre} pli${nombre > 1 ? 's' : ''} pour son équipe`
  return (
    <span className="tas-plis" role="img" aria-label={libelle} title={libelle}>
      {Array.from({ length: nombre }, (_, i) => (
        <span key={i} className="tas-plis__pli" />
      ))}
      {nombre === 0 && <span className="tas-plis__pli tas-plis__pli--vide" />}
      <strong>{nombre}</strong>
    </span>
  )
}

function Place({ siege, infos }: { siege: number; infos: InfosPlace }) {
  const maintenant = useMaintenant(500)
  const restant = infos.aLaMain ? secondesRestantes(infos.echeance, maintenant, infos.delai) : undefined
  const retour = infos.statut === 'deconnecte' ? secondesRestantes(infos.retourAvant, maintenant) : undefined
  const equipe = equipeDe(siege)
  const classes = ['place', `place--equipe-${equipe === 0 ? 'a' : 'b'}`]
  if (infos.aLaMain) classes.push('place--active')
  if (infos.moi) classes.push('place--moi')
  if (infos.statut && infos.statut !== 'connecte' && infos.statut !== 'bot') classes.push('place--alerte')
  const urgent = restant !== undefined && restant <= 5

  return (
    <div className={classes.join(' ')}>
      <div className="place__avatar" aria-hidden="true">
        {infos.bot ? '🤖' : infos.pseudo.charAt(0).toUpperCase()}
        {infos.donneur && (
          <span className="place__jeton" title="Donneur">
            D
          </span>
        )}
      </div>
      <div className="place__infos">
        <div className="place__pseudo">
          {infos.pseudo}
          {infos.moi && <span className="discret"> (vous)</span>}
        </div>
        <div className="place__details">
          {infos.elo !== undefined && !infos.bot && <span className="place__elo">{infos.elo}</span>}
          {infos.preneur && <span className="badge badge--preneur">Preneur</span>}
          {infos.belote && (
            <span key={infos.belote} className="badge badge--belote">
              {infos.belote === 'belote' ? 'Belote' : 'Rebelote'}
            </span>
          )}
          {infos.statut && infos.statut !== 'connecte' && (
            <span className={`badge badge--${infos.statut}`}>
              {STATUTS_SIEGE[infos.statut]}
              {retour !== undefined && ` · forfait dans ${duree(retour)}`}
            </span>
          )}
          {infos.plis !== undefined && <TasDePlis nombre={infos.plis} />}
        </div>
      </div>
      {restant !== undefined && (
        <div key={urgent ? restant : 'calme'} className={`place__chrono ${urgent ? 'place__chrono--urgent' : ''}`}>
          {restant}
        </div>
      )}
      {restant !== undefined && infos.delai ? (
        <div className="place__temps" aria-hidden="true">
          <div
            className={`place__temps-barre ${urgent ? 'place__temps-barre--urgent' : ''}`}
            style={{ width: `${Math.min(100, (restant / infos.delai) * 100)}%` }}
          />
        </div>
      ) : null}
      {infos.enchere && (
        <div key={libelleEnchere(infos.enchere)} className={`bulle bulle--${infos.enchere.action}`}>
          <LibelleEnchere enchere={infos.enchere} />
        </div>
      )}
      {infos.main && infos.main.length > 0 && (
        <div className="place__main-visible">
          {infos.main.map((c) => (
            <Carte key={c} carte={c} taille="petite" />
          ))}
        </div>
      )}
      {!infos.main && !infos.moi && infos.nbCartes !== undefined && infos.nbCartes > 0 && (
        <div className="place__dos" aria-label={`${infos.nbCartes} cartes`} style={{ '--n': infos.nbCartes } as CSSProperties}>
          {Array.from({ length: infos.nbCartes }, (_, i) => (
            <Carte key={i} cachee taille="petite" style={{ '--i': i } as CSSProperties} />
          ))}
        </div>
      )}
    </div>
  )
}

export function Tapis({ bas, places, pli, gagnantPli, ramasse, centre, annonce, surimpression }: Props) {
  const classesPli = ['pli']
  if (ramasse && gagnantPli !== undefined) classesPli.push('pli--ramasse', `pli--vers-${position(gagnantPli, bas)}`)
  return (
    <div className="tapis">
      {SIEGES.map((s) => {
        const infos = places[s]
        return (
          <div key={s} className={`tapis__place tapis__place--${position(s, bas)}`}>
            {infos ? <Place siege={s} infos={infos} /> : <div className="place place--vide">Siège libre</div>}
          </div>
        )
      })}
      <div className="tapis__centre">
        {annonce && <div className="tapis__annonce">{annonce}</div>}
        {centre ?? (
          <div className={classesPli.join(' ')}>
            {pli.map((cj) => (
              <div
                key={cj.carte}
                className={`pli__carte pli__carte--${position(cj.siege, bas)} ${gagnantPli === cj.siege ? 'pli__carte--gagnante' : ''}`}
                style={{ '--r': `${inclinaison(cj.carte)}deg` } as CSSProperties}
              >
                <Carte carte={cj.carte} gagnante={gagnantPli === cj.siege} />
              </div>
            ))}
          </div>
        )}
      </div>
      {surimpression && <div className="tapis__surimpression">{surimpression}</div>}
    </div>
  )
}
