import { useEffect, useRef, useState, type CSSProperties } from 'react'

const TEINTES = ['var(--or)', 'var(--equipe-a)', 'var(--equipe-b)', 'var(--vert-vif)', 'var(--creme)']

/** Pluie de confettis pixel, pseudo-aléatoire mais stable. */
export function Confettis({ nombre = 60 }: { nombre?: number }) {
  return (
    <div className="confettis" aria-hidden="true">
      {Array.from({ length: nombre }, (_, i) => (
        <i
          key={i}
          style={
            {
              '--x': `${(i * 37) % 100}%`,
              '--dx': `${((i * 29) % 21) - 10}vw`,
              '--delai': `${(i * 53) % 1400}ms`,
              '--duree': `${2200 + ((i * 17) % 1200)}ms`,
              '--rot': `${360 + ((i * 71) % 540)}deg`,
              '--teinte': TEINTES[i % TEINTES.length],
              '--taille': `${6 + (i % 3) * 3}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

const mouvementReduit = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** Nombre qui défile jusqu'à sa nouvelle valeur. */
export function NombreAnime({ valeur, duree = 900 }: { valeur: number; duree?: number }) {
  const [affiche, setAffiche] = useState(valeur)
  const courant = useRef(valeur)

  useEffect(() => {
    const depart = courant.current
    if (depart === valeur) return
    const total = mouvementReduit() ? 0 : duree
    const debut = performance.now()
    let id = requestAnimationFrame(function etape(t) {
      const p = total === 0 ? 1 : Math.min(1, (t - debut) / total)
      const v = Math.round(depart + (valeur - depart) * (1 - (1 - p) ** 3))
      courant.current = v
      setAffiche(v)
      if (p < 1) id = requestAnimationFrame(etape)
    })
    return () => cancelAnimationFrame(id)
  }, [valeur, duree])

  return <>{affiche}</>
}
