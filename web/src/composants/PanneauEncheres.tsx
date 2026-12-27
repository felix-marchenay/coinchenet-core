import { useState } from 'react'
import type { Atout, DonneesEnchere, OptionsEnchere } from '../api/types'
import { ATOUTS, libelleValeur, NOMS_ATOUTS, VALEURS_ANNONCE } from '../jeu/libelles'
import { SymboleAtout } from './Symbole'

interface Props {
  options: OptionsEnchere
  onEncherir: (e: DonneesEnchere) => void
  desactive?: boolean
}

export function PanneauEncheres({ options, onEncherir, desactive }: Props) {
  const [valeur, setValeur] = useState<number>()
  const [atout, setAtout] = useState<Atout>()
  const valeurs = options.annonce_min ? VALEURS_ANNONCE.filter((v) => v >= (options.annonce_min ?? 0)) : []
  const valeurChoisie = valeur !== undefined && valeurs.includes(valeur) ? valeur : undefined

  return (
    <div className="encheres" role="group" aria-label="Enchères">
      {valeurs.length > 0 && (
        <>
          <div className="encheres__ligne">
            {valeurs.map((v) => (
              <button
                key={v}
                type="button"
                className={`jeton-enchere ${valeurChoisie === v ? 'jeton-enchere--choisi' : ''}`}
                onClick={() => setValeur(v)}
                disabled={desactive}
              >
                {libelleValeur(v)}
              </button>
            ))}
          </div>
          <div className="encheres__ligne">
            {ATOUTS.map((a) => (
              <button
                key={a}
                type="button"
                title={NOMS_ATOUTS[a]}
                aria-label={NOMS_ATOUTS[a]}
                className={['jeton-enchere', 'jeton-enchere--atout', atout === a ? 'jeton-enchere--choisi' : ''].join(' ')}
                onClick={() => setAtout(a)}
                disabled={desactive}
              >
                <SymboleAtout atout={a} />
              </button>
            ))}
          </div>
        </>
      )}
      <div className="encheres__ligne encheres__actions">
        {options.passe && (
          <button type="button" className="bouton bouton--secondaire" onClick={() => onEncherir({ action: 'passe' })} disabled={desactive}>
            Passer
          </button>
        )}
        {valeurs.length > 0 && (
          <button
            type="button"
            className="bouton"
            disabled={desactive || valeurChoisie === undefined || !atout}
            onClick={() => valeurChoisie !== undefined && atout && onEncherir({ action: 'annonce', valeur: valeurChoisie, atout })}
          >
            {valeurChoisie !== undefined && atout ? (
              <>
                Annoncer {libelleValeur(valeurChoisie)} <SymboleAtout atout={atout} />
              </>
            ) : (
              'Annoncer'
            )}
          </button>
        )}
        {options.coinche && (
          <button type="button" className="bouton bouton--danger bouton--tentant" onClick={() => onEncherir({ action: 'coinche' })} disabled={desactive}>
            Coincher
          </button>
        )}
        {options.surcoinche && (
          <button type="button" className="bouton bouton--danger bouton--tentant" onClick={() => onEncherir({ action: 'surcoinche' })} disabled={desactive}>
            Surcoincher
          </button>
        )}
      </div>
    </div>
  )
}
