const titreInitial = typeof document !== 'undefined' ? document.title : ''
let audio: AudioContext | undefined

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) document.title = titreInitial
  })
}

function bip() {
  try {
    audio ??= new AudioContext()
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.08, audio.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.35)
    osc.connect(gain).connect(audio.destination)
    osc.start()
    osc.stop(audio.currentTime + 0.35)
  } catch {
    // Pas de son : le navigateur l'interdit avant toute interaction.
  }
}

/** Prévient le joueur quand l'onglet est en arrière-plan : titre de la page et bip. */
export function alerter(texte: string) {
  if (typeof document === 'undefined' || !document.hidden) return
  document.title = `● ${texte} — Coinchenet`
  bip()
}
