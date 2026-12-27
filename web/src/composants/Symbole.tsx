import type { Atout, Contrat, Couleur, Enchere } from '../api/types'
import { estCouleur, estRouge } from '../jeu/cartes'
import { libelleEnchere, libelleValeur, NOMS_ATOUTS } from '../jeu/libelles'

// Pixel art 11×11 : X plein, o reflet.
const DESSINS: Record<Couleur, readonly string[]> = {
  coeur: [
    '..XX...XX..',
    '.XXXX.XXXX.',
    'XooXXXXXXXX',
    'XoXXXXXXXXX',
    'XXXXXXXXXXX',
    'XXXXXXXXXXX',
    '.XXXXXXXXX.',
    '..XXXXXXX..',
    '...XXXXX...',
    '....XXX....',
    '.....X.....',
  ],
  carreau: [
    '.....X.....',
    '....XXX....',
    '....XXX....',
    '...XoXXX...',
    '..XoXXXXX..',
    '.XXXXXXXXX.',
    '..XXXXXXX..',
    '...XXXXX...',
    '....XXX....',
    '....XXX....',
    '.....X.....',
  ],
  pique: [
    '.....X.....',
    '....XXX....',
    '...XXXXX...',
    '..XoXXXXX..',
    '.XoXXXXXXX.',
    'XXXXXXXXXXX',
    'XXXXXXXXXXX',
    '.XXX.X.XXX.',
    '.....X.....',
    '....XXX....',
    '..XXXXXXX..',
  ],
  trefle: [
    '....XXX....',
    '...XoXXX...',
    '...XXXXX...',
    '....XXX....',
    '.XX..X..XX.',
    'XoXXXXXXXXX',
    'XXXXXXXXXXX',
    '.XX..X..XX.',
    '.....X.....',
    '....XXX....',
    '..XXXXXXX..',
  ],
}

function chemin(lignes: readonly string[], motif: RegExp): string {
  let d = ''
  lignes.forEach((ligne, y) => {
    for (const m of ligne.matchAll(motif)) d += `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`
  })
  return d
}

const CHEMINS = Object.fromEntries(
  Object.entries(DESSINS).map(([c, lignes]) => [c, { forme: chemin(lignes, /[Xo]+/g), reflet: chemin(lignes, /o+/g) }]),
) as Record<Couleur, { forme: string; reflet: string }>

export function Symbole({ couleur, className = '' }: { couleur: Couleur; className?: string }) {
  const { forme, reflet } = CHEMINS[couleur]
  return (
    <svg
      className={`symbole ${estRouge(couleur) ? 'symbole--rouge' : 'symbole--noir'} ${className}`}
      viewBox="0 0 11 11"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path d={forme} fill="currentColor" />
      <path d={reflet} fill="#fff" fillOpacity={0.45} />
    </svg>
  )
}

export function SymboleAtout({ atout }: { atout: Atout }) {
  if (!estCouleur(atout)) return <span className="symbole-texte">{atout === 'sans-atout' ? 'SA' : 'TA'}</span>
  return (
    <>
      <Symbole couleur={atout} />
      <span className="visuellement-cache">{NOMS_ATOUTS[atout]}</span>
    </>
  )
}

export function LibelleContrat({ contrat, multiplicateur = 1 }: { contrat: Contrat; multiplicateur?: number }) {
  return (
    <span className="libelle-contrat">
      {libelleValeur(contrat.valeur)} <SymboleAtout atout={contrat.atout} />
      {multiplicateur === 4 ? ' surcoinché' : multiplicateur === 2 ? ' coinché' : ''}
    </span>
  )
}

export function LibelleEnchere({ enchere }: { enchere: Pick<Enchere, 'action' | 'contrat'> }) {
  if (enchere.action === 'annonce' && enchere.contrat) return <LibelleContrat contrat={enchere.contrat} />
  return <>{libelleEnchere(enchere)}</>
}
