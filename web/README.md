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

En production, le client et l'API ont chacun leur domaine (`coinchenet.felixma.fr` et `api.coinchenet.felixma.fr`). Les deux sont servis par le Caddy de la stack de [coinchenet-core](https://github.com/felix-marchenay/coinchenet-core) (`deploy/`).

**Déploiement continu.** À chaque merge sur `master`, la CI vérifie le client (types, lint, tests). Elle le construit ensuite avec `VITE_API_URL` et envoie l'archive au serveur. Là, `coinchenet-deployer web <commit>` la publie d'un bloc et garde les 5 dernières versions. Le retour en arrière est décrit dans le README de coinchenet-core.

Réglages GitHub (*Settings → Secrets and variables → Actions*) :

| Nom | Type | Valeur |
|-----|------|--------|
| `DEPLOY_SSH_KEY` | secret | Clé privée de la CI, restreinte sur le serveur à `coinchenet-deployer web` |
| `DEPLOY_HOST` | variable | Adresse du serveur |
| `DEPLOY_KNOWN_HOSTS` | variable | Clé d'hôte du serveur (`<adresse> ssh-ed25519 …`) |
| `VITE_API_URL` | variable | Adresse de l'API (`https://api.coinchenet.felixma.fr`) |

**Avec l'image Docker.** Pour héberger le client ailleurs, `make build VITE_API_URL=https://…` produit une image Caddy. Elle sert le client sur le port 8080, sans root, avec repli SPA et cache long sur `/assets/`. Côté serveur, `COINCHE_URL_FRONT` et `COINCHE_ORIGINES` doivent désigner le domaine du client.

En développement, Vite relaie les chemins de l'API vers le serveur sur la même origine (`/auth/…`, `/ws`, `/moi`, `/joueurs…`, `/parties…`, `/classement`, `/tables`, `/regles`, `/bots`, `/version`, `/sante`, `/pret`) : ils ne doivent jamais servir de routes au client. Les pages du client sont `/`, `/connexion`, `/jeu`, `/salon/:code`, `/profil/:id`, `/palmares`, `/top-flop`, `/partie/:id` et `/aide`.

Les pages légales (`/confidentialite` et `/cgu`, avec les mentions légales) sont du HTML statique, lisible sans JavaScript : `confidentialite.html` et `cgu.html`, construits par Vite à côté de l'application et servis par Caddy (`try_files {path} {path}.html /index.html`). En développement : `/confidentialite.html` et `/cgu.html`.

## Architecture

```
src/api          types du protocole, client REST, client WebSocket (ticket, reconnexion automatique)
src/jeu          logique pure et testée : cartes, sièges, distribution, application des messages, replay
src/store        état global (zustand) : session, connexion, file classée, duos, partie en cours
src/composants   tapis, cartes, enchères, scores, chat, salon, modales…
src/pages        une page par route
```

L'état de la partie suit le serveur : l'instantané `partie.etat`, reçu à chaque (re)connexion, est complété message par message (`src/jeu/partie.ts`). Les doublons et les messages déjà inclus dans l'instantané sont écartés grâce à `seq`. Le replay rejoue le journal d'une partie terminée, distribution comprise (`src/jeu/replay.ts`).
