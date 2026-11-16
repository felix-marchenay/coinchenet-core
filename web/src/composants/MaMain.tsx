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

export function MaMain({ main, atout, jouables, onJouer, desactive }: Props) {
  const triee = trierMain(main, atout)
  const aJouer = !!jouables && jouables.length > 0 && !desactive
  return (
    <div className={`ma-main ${aJouer ? 'ma-main--a-jouer' : ''}`} style={{ ['--nb' as string]: triee.length }}>
      {triee.map((c) => {
        const jouable = aJouer && jouables.includes(c)
        return (
          <Carte
            key={c}
            carte={c}
            jouable={jouable}
            grisee={aJouer && !jouable}
            onClick={onJouer ? () => onJouer(c) : undefined}
          />
        )
      })}
    </div>
  )
}
