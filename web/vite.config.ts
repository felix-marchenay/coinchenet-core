import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// En développement, le serveur Vite relaie l'API : le navigateur ne voit qu'une origine,
// et le WebSocket passe le contrôle d'origine du serveur (même hôte).
const api = process.env.COINCHE_API ?? 'http://localhost:8080'
const routesApi = '^/(sante|pret|version|regles|moi|joueurs|classement|parties|tables|auth)(/|$|\\?)'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      [routesApi]: { target: api },
      '/ws': { target: api, ws: true },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
