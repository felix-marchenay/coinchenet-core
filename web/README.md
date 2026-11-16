# Coinchenet — client web

Le client web de [Coinchenet](https://github.com/felix-marchenay/coinchenet-core), la coinche en ligne : parties classées en solo ou en duo, tables privées avec bots, profil et évolution de l'ELO, palmarès, replay coup par coup.

React 19, TypeScript, Vite, zustand et react-router. Le protocole client ↔ serveur est décrit dans `docs/protocole.md` du dépôt du serveur.

## Démarrage rapide

Seul Docker est nécessaire. Le serveur de jeu doit tourner (`make up` dans `coinchenet-core`) : le client rejoint son réseau Docker et Vite relaie l'API et le WebSocket vers lui.

```bash
make up      # client sur http://localhost:5173, rechargement à chaud
make logs
make down
```

La stack de développement du serveur active la connexion par simple pseudo : il suffit de choisir un pseudo sur la page de connexion.

Sans Docker, avec Node 22 : `npm ci` puis `COINCHE_API=http://localhost:8080 npm run dev`.

## Commandes

| Commande | Rôle |
|---|---|
| `make up` / `make down` / `make logs` | Démarre, arrête ou suit le serveur de développement |
| `make install` | Réinstalle les dépendances (`npm ci`) |
| `make typecheck` / `make lint` / `make test` | Types (tsc), analyse statique (ESLint), tests unitaires (Vitest) |
| `make qualite` | Les trois à la suite |
| `make dist` | Construit le client dans `dist/` |
| `make build` | Construit l'image de production `coincheweb:local` |

## Configuration

| Variable | Où | Défaut | Rôle |
|---|---|---|---|
| `COINCHE_API` | développement | `http://serveur:8080` | Serveur de jeu vers lequel Vite relaie l'API |
| `COINCHE_WEB_PORT` | développement | `5173` | Port local du client |
| `VITE_API_URL` | build | vide | Adresse de l'API si elle n'est pas sur le même domaine que le client |

## Déploiement

Le client est une application statique. Deux façons de la servir :

**Sur le même domaine que l'API (recommandé).** La stack de production du serveur (`deploy/` de `coinchenet-core`) sert le client avec son Caddy : `make dist`, puis copier `dist/` dans `deploy/web` du serveur, ou pointer `COINCHE_WEB` vers ce dossier. Rien d'autre à configurer : cookies, CORS et WebSocket restent sur la même origine.

**Avec l'image Docker.** `make build` produit une image Caddy qui sert le client sur le port 8080, sans root, avec repli SPA et cache long sur `/assets/`. Elle s'utilise :
- derrière le Caddy du serveur, en remplaçant le `file_server` du client par un `reverse_proxy` vers ce conteneur ;
- ou seule, sur un sous-domaine (ex. `app.coinche.net` et `api.coinche.net`) : construire avec `make build VITE_API_URL=https://api.coinche.net` et régler côté serveur `COINCHE_URL_FRONT`, `COINCHE_ORIGINES` et `COINCHE_COOKIE_DOMAINE`.

Les chemins de l'API (`/auth/…`, `/ws`, `/moi`, `/joueurs…`, `/parties/…`, `/classement`, `/tables`, `/regles`, `/version`, `/sante`, `/pret`) ne doivent jamais servir de routes au client, puisqu'ils partagent le domaine. Les pages du client sont `/`, `/connexion`, `/jeu`, `/salon/:code`, `/profil/:id`, `/palmares`, `/partie/:id` et `/aide`.

## Architecture

```
src/api          types du protocole, client REST, client WebSocket (ticket, reconnexion automatique)
src/jeu          logique pure et testée : cartes, sièges, distribution, application des messages, replay
src/store        état global (zustand) : session, connexion, file classée, duos, partie en cours
src/composants   tapis, cartes, enchères, scores, chat, salon, modales…
src/pages        une page par route
```

L'état de la partie suit le serveur : l'instantané `partie.etat`, reçu à chaque (re)connexion, est complété message par message (`src/jeu/partie.ts`). Les doublons et les messages déjà inclus dans l'instantané sont écartés grâce à `seq`. Le replay rejoue le journal d'une partie terminée, distribution comprise (`src/jeu/replay.ts`).
