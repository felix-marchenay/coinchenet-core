import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { MiseEnPage } from './MiseEnPage'
import { Accueil } from './pages/Accueil'
import { Aide } from './pages/Aide'
import { Connexion } from './pages/Connexion'
import { Introuvable } from './pages/Introuvable'
import { Jeu } from './pages/Jeu'
import { Palmares } from './pages/Palmares'
import { Partie } from './pages/Partie'
import { Profil } from './pages/Profil'
import { RejoindreSalon } from './pages/Salon'
import { TopFlop } from './pages/TopFlop'
import './styles/global.css'

// Ces chemins ne doivent pas recouvrir ceux de l'API (/joueurs, /parties, /classement…),
// servie sur le même domaine.
const routeur = createBrowserRouter([
  {
    element: <MiseEnPage />,
    children: [
      { path: '/', element: <Accueil /> },
      { path: '/connexion', element: <Connexion /> },
      { path: '/jeu', element: <Jeu /> },
      { path: '/salon/:code', element: <RejoindreSalon /> },
      { path: '/profil/:id', element: <Profil /> },
      { path: '/palmares', element: <Palmares /> },
      { path: '/top-flop', element: <TopFlop /> },
      { path: '/partie/:id', element: <Partie /> },
      { path: '/aide', element: <Aide /> },
      { path: '*', element: <Introuvable /> },
    ],
  },
])

createRoot(document.getElementById('racine')!).render(
  <StrictMode>
    <RouterProvider router={routeur} />
  </StrictMode>,
)
