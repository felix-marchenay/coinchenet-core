import { useState } from 'react'
import type { PointElo } from '../api/types'
import { jourLisible } from '../outils/temps'

const L = 640
const H = 200
const M = { haut: 12, droite: 12, bas: 24, gauche: 44 }

/** Évolution de l'ELO, partie par partie. */
export function GraphiqueElo({ points, initial }: { points: PointElo[]; initial: number }) {
  const [survol, setSurvol] = useState<number>()
  if (points.length === 0) return <p className="discret">Aucune partie classée pour l’instant.</p>

  const ordonnes = [...points].sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
  const valeurs = [ordonnes[0]!.elo - ordonnes[0]!.delta, ...ordonnes.map((p) => p.elo)]
  const min = Math.min(...valeurs, initial) - 20
  const max = Math.max(...valeurs, initial) + 20
  const x = (i: number) => M.gauche + (i / Math.max(1, valeurs.length - 1)) * (L - M.gauche - M.droite)
  const y = (v: number) => M.haut + (1 - (v - min) / (max - min)) * (H - M.haut - M.bas)
  const trace = valeurs.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const graduations = [min + 20, Math.round((min + max) / 2), max - 20]
  const actif = survol !== undefined ? ordonnes[survol - 1] : undefined

  return (
    <div className="graphique-elo">
      <svg viewBox={`0 0 ${L} ${H}`} role="img" aria-label="Évolution de l’ELO" onMouseLeave={() => setSurvol(undefined)}>
        {graduations.map((g) => (
          <g key={g}>
            <line x1={M.gauche} x2={L - M.droite} y1={y(g)} y2={y(g)} className="graphique-elo__grille" />
            <text x={M.gauche - 6} y={y(g) + 4} textAnchor="end" className="graphique-elo__axe">
              {Math.round(g)}
            </text>
          </g>
        ))}
        <path d={trace} className="graphique-elo__courbe" />
        {valeurs.map((v, i) => (
          <circle
            key={i}
            cx={x(i)}
            cy={y(v)}
            r={survol === i ? 5 : 3}
            className="graphique-elo__point"
            onMouseEnter={() => setSurvol(i)}
          />
        ))}
        <text x={M.gauche} y={H - 6} className="graphique-elo__axe">
          {jourLisible(ordonnes[0]!.date)}
        </text>
        <text x={L - M.droite} y={H - 6} textAnchor="end" className="graphique-elo__axe">
          {jourLisible(ordonnes[ordonnes.length - 1]!.date)}
        </text>
      </svg>
      <div className="graphique-elo__legende">
        {actif ? (
          <>
            {jourLisible(actif.date)} : <strong>{actif.elo}</strong>{' '}
            <span className={actif.delta >= 0 ? 'positif' : 'negatif'}>({actif.delta >= 0 ? `+${actif.delta}` : actif.delta})</span>
          </>
        ) : (
          <span className="discret">Survolez un point pour le détail.</span>
        )}
      </div>
    </div>
  )
}
