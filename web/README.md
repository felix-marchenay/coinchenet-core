# Coinchenet — client web

Parties classées en solo ou en duo, tables privées avec bots, profil et évolution de l'ELO, palmarès, replay coup par coup.

React 19, TypeScript, Vite, zustand et react-router. Le protocole client ↔ serveur est décrit dans [`docs/protocole.md`](../docs/protocole.md).

`make up`, à la racine du dépôt, lance le client et le serveur ; les commandes `make web-…` vérifient et construisent le client. En développement, il suffit de choisir un pseudo pour se connecter.

Sans Docker, avec Node 22 : `npm ci` puis `COINCHE_API=http://localhost:8080 npm run dev`.

## Configuration

| Variable | Où | Défaut | Rôle |
|---|---|---|---|
| `COINCHE_API` | développement | `http://serveur:8080` | Serveur de jeu vers lequel Vite relaie l'API |
| `COINCHE_WEB_PORT` | développement | `5173` | Port local du client |
| `VITE_API_URL` | build | vide | Adresse de l'API si elle n'est pas sur le même domaine que le client |

## Déploiement

Le client part en production à chaque merge sur `master` qui touche `web/` : voir le [README principal](../README.md#déploiement).

**Avec l'image Docker.** Pour héberger le client ailleurs, `make web-build VITE_API_URL=https://…` produit une image Caddy. Elle sert le client sur le port 8080, sans root, avec repli SPA et cache long sur `/assets/`. Côté serveur, `COINCHE_URL_FRONT` et `COINCHE_ORIGINES` doivent désigner le domaine du client.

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
