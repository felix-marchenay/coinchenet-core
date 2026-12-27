import { useEffect, useState } from 'react'

/** Horloge qui se met à jour périodiquement, pour les comptes à rebours. */
export function useMaintenant(intervalle = 250): number {
  const [maintenant, setMaintenant] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setMaintenant(Date.now()), intervalle)
    return () => clearInterval(id)
  }, [intervalle])
  return maintenant
}

/** `max` masque la pause que le serveur ajoute au temps de réflexion après un pli. */
export function secondesRestantes(echeance: string | undefined, maintenant: number, max = Infinity): number | undefined {
  if (!echeance) return undefined
  return Math.min(max, Math.max(0, Math.ceil((Date.parse(echeance) - maintenant) / 1000)))
}

export function duree(secondes: number): string {
  const s = Math.max(0, Math.floor(secondes))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const formatDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })
const formatJour = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })

export const dateLisible = (iso: string) => formatDate.format(new Date(iso))
export const jourLisible = (iso: string) => formatJour.format(new Date(iso))

export function dureePartie(debut: string, fin?: string): string | undefined {
  if (!fin) return undefined
  const minutes = Math.round((Date.parse(fin) - Date.parse(debut)) / 60000)
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`
}
