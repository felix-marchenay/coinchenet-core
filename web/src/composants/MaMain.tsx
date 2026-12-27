import { useEffect, useState, type CSSProperties } from 'react'
import type { Atout, Carte as TCarte } from '../api/types'
import { trierMain } from '../jeu/cartes'
import { Carte } from './Carte'

interface Props {
  main: TCarte[]
  atout?: Atout
  jouables?: TCarte[]
  onJouer?: (c: TCarte) => void
  desactive?: boolean
}

const DUREE_DISTRIBUTION = 1600

/** Main en éventail ; la distribution s'anime au montage (clé par mène côté parent). */
export function MaMain({ main, atout, jouables, onJouer, desactive }: Props) {
  const [lancee, setLancee] = useState<TCarte>()
  // Limitée au début : une carte déplacée dans le DOM par un nouveau tri rejouerait son animation.
  const [distribution, setDistribution] = useState(true)
  useEffect(() => {
    const id = setTimeout(() => setDistribution(false), DUREE_DISTRIBUTION)
    return () => clearTimeout(id)
  }, [])
  const triee = trierMain(main, atout)
  const aJouer = !!jouables && jouables.length > 0 && !desactive
  return (
    <div
      className={`ma-main ${aJouer ? 'ma-main--a-jouer' : ''} ${distribution ? 'ma-main--distribution' : ''}`}
      style={{ '--n': triee.length } as CSSProperties}
    >
      {triee.map((c, i) => {
        const jouable = aJouer && jouables.includes(c)
        return (
          <div key={c} className="ma-main__place" style={{ '--i': i } as CSSProperties}>
            <Carte
              carte={c}
              jouable={jouable}
              grisee={aJouer && !jouable}
              className={desactive && lancee === c ? 'carte--lancee' : ''}
              onClick={
                onJouer
                  ? () => {
                      setLancee(c)
                      onJouer(c)
                    }
                  : undefined
              }
            />
          </div>
        )
      })}
    </div>
  )
}
