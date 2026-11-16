import type { ReactNode } from 'react'
import type { Carte as TCarte, CarteJouee, Enchere, StatutSiege } from '../api/types'
import { libelleEnchere, STATUTS_SIEGE } from '../jeu/libelles'
import { equipeDe, position, SIEGES } from '../jeu/sieges'
import { duree, secondesRestantes, useMaintenant } from '../outils/temps'
import { Carte } from './Carte'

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
  enchere?: Enchere
  belote?: 'belote' | 'rebelote'
  nbCartes?: number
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
  /** Contenu affiché au centre à la place du pli (résultat de mène…). */
  centre?: ReactNode
  /** Information sur le contrat, au-dessus du pli. */
  annonce?: ReactNode
}

function Place({ siege, infos }: { siege: number; infos: InfosPlace }) {
  const maintenant = useMaintenant(500)
  const restant = infos.aLaMain ? secondesRestantes(infos.echeance, maintenant) : undefined
  const retour = infos.statut === 'deconnecte' ? secondesRestantes(infos.retourAvant, maintenant) : undefined
  const equipe = equipeDe(siege)
  const classes = ['place', `place--equipe-${equipe === 0 ? 'a' : 'b'}`]
  if (infos.aLaMain) classes.push('place--active')
  if (infos.statut && infos.statut !== 'connecte' && infos.statut !== 'bot') classes.push('place--alerte')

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
          {infos.elo !== undefined && !infos.bot && <span>{infos.elo}</span>}
          {infos.preneur && <span className="badge badge--preneur">Preneur</span>}
          {infos.belote && <span className="badge badge--belote">{infos.belote === 'belote' ? 'Belote' : 'Rebelote'}</span>}
          {infos.statut && infos.statut !== 'connecte' && (
            <span className={`badge badge--${infos.statut}`}>
              {STATUTS_SIEGE[infos.statut]}
              {retour !== undefined && ` · forfait dans ${duree(retour)}`}
            </span>
          )}
        </div>
      </div>
      {restant !== undefined && <div className={`place__chrono ${restant <= 5 ? 'place__chrono--urgent' : ''}`}>{restant}</div>}
      {infos.enchere && (
        <div className={`bulle bulle--${infos.enchere.action}`}>{libelleEnchere(infos.enchere)}</div>
      )}
      {infos.main && infos.main.length > 0 && (
        <div className="place__main-visible">
          {infos.main.map((c) => (
            <Carte key={c} carte={c} taille="petite" />
          ))}
        </div>
      )}
      {!infos.main && !infos.moi && infos.nbCartes !== undefined && infos.nbCartes > 0 && (
        <div className="place__dos" aria-label={`${infos.nbCartes} cartes`}>
          {Array.from({ length: infos.nbCartes }, (_, i) => (
            <Carte key={i} cachee taille="petite" />
          ))}
        </div>
      )}
    </div>
  )
}

export function Tapis({ bas, places, pli, gagnantPli, centre, annonce }: Props) {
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
          <div className="pli">
            {pli.map((cj) => (
              <div key={cj.carte} className={`pli__carte pli__carte--${position(cj.siege, bas)}`}>
                <Carte carte={cj.carte} gagnante={gagnantPli === cj.siege} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
