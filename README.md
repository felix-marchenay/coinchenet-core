# Coinchenet — la coinche en ligne

Le serveur de jeu (Go, à la racine) et le client web (React, dans [`web/`](web)) du « chess.com de la coinche » : parties en ligne en temps réel, bots, file classée avec classement ELO, tables privées entre amis et replay complet des parties.

- **Moteur de règles complet** : enchères avec coinche et surcoinche, sans-atout et tout-atout, capot et générale, belote, dix de der, deux modes de décompte.
- **Parties en temps réel** en WebSocket. Un bot remplace un joueur absent ou déconnecté, et complète une table privée.
- **File classée** en solo ou en duo, avec appariement par ELO et acceptation de la table trouvée. Le classement ELO est individuel, et un abandon est pénalisé.
- **Event sourcing** : chaque partie est journalisée et peut être rejouée coup par coup.
- **Plusieurs instances possibles** derrière un répartiteur. Si une instance s'arrête, les autres reprennent ses parties depuis le journal.
- **Connexion OAuth** (Google, Discord), métriques Prometheus et journaux JSON.

La spécification fonctionnelle et les décisions prises sont dans [`spec.md`](spec.md). Le protocole client est documenté dans [`docs/protocole.md`](docs/protocole.md).

## Démarrage rapide

Seul Docker est nécessaire : Go, Node, les tests et les linters tournent dans des conteneurs.

```bash
make up                      # client sur http://localhost:5173, serveur sur http://localhost:8080
COINCHE_PORT=8188 make up    # serveur sur un autre port (COINCHE_WEB_PORT pour le client)
make up-serveur              # sans le client
make logs
```

La stack de développement active la connexion par pseudo (`COINCHE_AUTH_DEV=true`) :

```bash
curl -s -X POST localhost:8080/auth/dev -H 'Content-Type: application/json' -d '{"pseudo":"Alice"}'
# → {"joueur": {...}, "token": "…"}

TOKEN=…
curl -s -X POST localhost:8080/tables -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{}'
# → {"table": "…", "code": "K7M2QX", …}

websocat -H "Authorization: Bearer $TOKEN" ws://localhost:8080/ws
{"type":"table.rejoindre","data":{"code":"K7M2QX"}}
{"type":"table.bot","data":{"siege":1,"profil":"leo"}}
{"type":"table.bot","data":{"siege":2}}
{"type":"table.bot","data":{"siege":3}}
{"type":"table.lancer"}
```

## Commandes

| Commande | Rôle |
|---|---|
| `make up` / `make down` / `make logs` | Démarre, arrête ou suit la stack de développement |
| `make test` | Tests unitaires, sans base |
| `make test-race` | Tests unitaires avec le détecteur de concurrence |
| `make test-integration` | Tests contre Postgres et Redis, dont le test de bout en bout à deux instances |
| `make test-coverage` | Couverture des tests unitaires |
| `make lint` / `make fmt` | golangci-lint (avec des règles d'architecture) et formatage |
| `make simulate N=5000` | Fait jouer N parties entre bots et vérifie les invariants |
| `make build` | Construit l'image de production du serveur |
| `make web-qualite` | Client : types, lint et tests |
| `make web-dist` / `make web-build` | Client : fichiers de production, ou image Docker |

Le binaire `coinchenet` propose les sous-commandes `serveur` (par défaut), `migrer`, `simuler`, `tournoi`, `sante` et `version`.

## Architecture

```
cmd/coinchenet            point d'entrée (serveur, migrations, simulation, healthcheck)
internal/coinche          moteur de règles pur : aucune E/S, aucun hasard non injecté
internal/bot              bot à règles (enchères et jeu de la carte)
internal/simulation       parties entre bots, avec vérification des invariants
internal/classement       calcul de l'ELO
internal/table            acteur de table, événements, délais, reprise, registre des tables
internal/matchmaking      file classée : appariement, propositions, duos, leader unique
internal/auth             OAuth 2.0 / OIDC, sessions, tickets WebSocket
internal/api              API REST et passerelle WebSocket
internal/stockage         postgres (journal, parties, joueurs, ELO) et redisstore (bus, verrous, sessions, file)
internal/application      assemblage et cycle de vie
```

`golangci-lint` (depguard) fait respecter deux règles : le moteur ne dépend que de la bibliothèque standard, et le domaine (`coinche`, `bot`, `classement`, `table`, `matchmaking`) ne dépend ni du stockage ni du transport.

### Une partie = un acteur

Chaque table est une goroutine qui traite ses commandes une par une : actions des joueurs, délais, bots, connexions. L'état d'une partie n'a donc besoin d'aucun verrou.

Chaque action est appliquée au moteur, puis le résultat est journalisé dans Postgres avant d'être diffusé. Le journal contient le paquet complet de chaque donne : la partie se rejoue sans aucun tirage.

### Plusieurs instances

Une table appartient à une seule instance à la fois, grâce à un verrou Redis prolongé en continu. Les commandes et les messages transitent par Redis Pub/Sub, quelle que soit l'instance où le joueur est connecté. Une seule instance, le leader, dirige la file classée.

Quand une instance s'arrête, ou qu'elle perd son verrou, une autre reprend la partie : elle rejoue le journal et prévient les joueurs. Leurs connexions se rattachent automatiquement à la partie reprise. Le test de bout en bout `internal/application` le vérifie avec deux instances réelles.

## Configuration

Toute la configuration passe par des variables d'environnement.

| Variable | Défaut | Rôle |
|---|---|---|
| `COINCHE_POSTGRES_URL` | **obligatoire** | URL Postgres |
| `COINCHE_REDIS_URL` | **obligatoire** | URL Redis |
| `COINCHE_ADRESSE` | `:8080` | Écoute HTTP / WebSocket |
| `COINCHE_ADRESSE_ADMIN` | `:9090` | `/metrics` (Prometheus) et `/debug/pprof/`, à ne pas exposer |
| `COINCHE_URL_PUBLIQUE` | `http://localhost:8080` | Adresse publique du serveur (retours OAuth) |
| `COINCHE_URL_FRONT` | `= URL publique` | Client web vers lequel on redirige après connexion |
| `COINCHE_ORIGINES` | `= URL front` | Origines autorisées (CORS et WebSocket), séparées par des virgules |
| `COINCHE_COOKIE_SECURE` / `COINCHE_COOKIE_DOMAINE` | `true` / vide | Cookie de session |
| `COINCHE_DUREE_SESSION` | `720h` | Durée glissante d'une session |
| `COINCHE_GOOGLE_CLIENT_ID` / `_SECRET` | vide | Active la connexion Google |
| `COINCHE_DISCORD_CLIENT_ID` / `_SECRET` | vide | Active la connexion Discord |
| `COINCHE_AUTH_DEV` | `false` | Connexion par simple pseudo, **développement uniquement** |
| `COINCHE_INSTANCE` | nom d'hôte | Identifiant de l'instance (verrous) |
| `COINCHE_LOG_NIVEAU` / `COINCHE_LOG_FORMAT` | `info` / `json` | Journaux (`texte` pour le développement) |
| `COINCHE_MIGRER_AU_DEMARRAGE` | `true` | Applique les migrations au démarrage (sans risque à plusieurs instances) |
| `COINCHE_DELAI_ACTION_CLASSEE` | `30` | Secondes par action en partie classée (15, 30 ou 60) |
| `COINCHE_DELAI_RETOUR` | `3m` | Délai de retour d'un joueur déconnecté avant le forfait (partie classée) |
| `COINCHE_DELAI_BOT` | `800ms` | Rythme des actions automatiques |
| `COINCHE_DELAI_DEMARRAGE` / `COINCHE_DELAI_ENTRE_MENES` | `3s` / `6s` | Pauses de mise en scène |
| `COINCHE_DELAI_ENTRE_PLIS` | `2s` | Pause ajoutée après chaque pli (le dernier de la mène compris) et après les enchères |
| `COINCHE_DELAI_LOBBY` | `30m` | Durée de vie d'une table privée non lancée |
| `COINCHE_ATTENTE_PAR_BOT` | `5s` | Faute d'adversaires dans la file, un bot rejoint la table à chaque palier de cette attente (`0` : jamais) |
| `COINCHE_INTERVALLE_REPRISE` | `10s` | Fréquence de recherche des parties orphelines |
| `COINCHE_DEBIT_WS` | `10` | Messages par seconde acceptés d'un client WebSocket |
| `COINCHE_ARRET_GRACIEUX` | `20s` | Temps laissé à l'arrêt propre |

## Bots

Chaque bot appartient à une famille, et c'est sa famille qui décide de sa façon de jouer. Il porte un prénom tiré au hasard parmi les dix de sa famille, par exemple Gisèle Kerfoule ou Django Narvaloche. Plusieurs membres d'une même famille peuvent s'asseoir à la même table, chacun avec son prénom.

| Famille | Style | Aux enchères | Au jeu |
|---------|-------|--------------|--------|
| Kerfoule | prudent | N'annoncent que ce qu'ils tiennent, soutiennent peu, ne surcoinchent jamais. Coinchent volontiers un contrat trop gourmand. | Attendent qu'un pli soit à l'abri avant de le charger. |
| McBalance | équilibré | Annoncent ce que vaut leur main et coinchent quand la chute est probable. | Idem. |
| Lashpa | agressif | Comptent sur leur partenaire, prennent la main le plus souvent possible, surenchérissent plutôt que de coincher. | Chargent le pli de leur partenaire dès que leur carte est maîtresse. |
| Narvaloche | casse-cou | Annoncent des capots à l'intuition, coinchent et surcoinchent au culot. | Chargent sans attendre. |

Un bot placé sans famille précise, ou qui remplace un joueur absent, est tiré au hasard parmi toutes les familles.

Six réglages font ces personnalités (`internal/bot/profils.go`, qui liste aussi les prénoms) :

- l'apport attendu du partenaire ;
- le soutien minimal pour monter sur son annonce ;
- l'estimation à partir de laquelle annoncer un capot non sûr ;
- les marges de coinche et de surcoinche ;
- la charge risquée.

`coinchenet tournoi` oppose les familles deux à deux et estime leur ELO. Les réglages actuels les gardent de force comparable, la personnalité change la façon de gagner :

```
graine 42, 3000 parties par rencontre
Profil                   ELO  Victoires   Prises/mène  Réussite   Coinches %   Capots
Kerfoule (prudent)      1190      48.6%         32.6%     84.7%         3.4%       11
McBalance (équilibré)   1199      49.9%         53.2%     71.1%         2.1%        9
Lashpa (agressif)       1205      50.7%         61.5%     67.2%         0.5%       11
Narvaloche (casse-cou)  1206      50.9%         53.3%     72.6%         6.0%       25
```

`coinchenet simuler -profils narvaloche,kerfoule` fait jouer deux familles l'une contre l'autre.

## Tests

- **Moteur** : tests tabulaires des règles de pose, des enchères et du décompte, une partie complète, et le rejeu.
- **Simulation** : des milliers de parties entre bots. Les invariants vérifiés sont :
  - 162 points par mène (250 en cas de capot) ;
  - chaque carte est jouée exactement une fois ;
  - le score cumulé est égal à la somme des mènes.
- **Tables** : `testing/synctest` (horloge virtuelle) pour les délais, les absences, le forfait après déconnexion, la reprise depuis le journal et les pannes de stockage.
- **Redis** avec miniredis.
- **Postgres** sur une base temporaire réelle (`-tags integration`).
- **Bout en bout** : deux instances, une partie privée avec bots, une partie classée entre quatre joueurs répartis sur les deux instances, et la reprise d'une partie après l'arrêt de l'instance qui l'exécutait.

## Déploiement

Le dossier [`deploy/`](deploy) contient la stack de production : Caddy (HTTPS automatique, WebSocket), deux instances du serveur, Postgres et Redis. L'API et le client web ont chacun leur domaine (`COINCHE_DOMAINE`, `COINCHE_DOMAINE_WEB`). Caddy sert le client depuis `web/courant`.

### Déploiement continu

Chaque merge sur `master` part en production. La CI ne vérifie et ne déploie que ce qui a changé depuis sa dernière réussite, le serveur avant le client :

- **API** : la CI publie `ghcr.io/felix-marchenay/coinchenet-core:sha-<commit>`, puis lance sur le serveur `coinchenet-deployer api <commit>` ([`deploy/deployer.sh`](deploy/deployer.sh)). Le script vérifie que le commit est sur `master` et y lit `compose.yaml` et `Caddyfile`. Il change ensuite d'image et attend que les instances soient saines. Si elles ne démarrent pas, il revient à la version précédente.
- **Client web** : la CI construit `web/` avec `VITE_API_URL` et envoie l'archive à `coinchenet-deployer web <commit>`. Le script la publie d'un bloc et garde les 5 dernières versions.

La CI se connecte en SSH avec l'utilisateur `deploiement`. Sa clé est restreinte à une seule commande (`restrict,command=…`), qui ne peut que déployer. Une modification de `deploy/deployer.sh` s'installe en relançant `preparer-serveur.sh`.

### Réglages depuis GitHub

Les réglages de production se gèrent dans GitHub et sont recopiés dans le `.env` du serveur à chaque déploiement :

- **Variables** : toute variable du dépôt dont le nom commence par `COINCHE_`, par exemple `COINCHE_LOG_NIVEAU`.
- **Secrets** : ceux que liste `.github/workflows/deploiement.yml`, c'est-à-dire les identifiants OAuth Google et Discord (`COINCHE_GOOGLE_CLIENT_ID`, `COINCHE_GOOGLE_CLIENT_SECRET`, `COINCHE_DISCORD_…`). Un nouveau secret s'ajoute à cette liste. Le workflow ne lit jamais tous les secrets d'un coup (`toJSON(secrets)`) : GitHub prendrait ce schéma pour une exfiltration et bloquerait le workflow.

Un secret l'emporte sur une variable de même nom.

Pour appliquer un changement sans nouveau commit : *Actions → Déploiement → Run workflow*, ou `gh workflow run deploiement.yml`.

- Les valeurs sont limitées aux lettres, chiffres et `._:/@,+=~-`.
- `COINCHE_IMAGE` est fixé par le déploiement.
- `POSTGRES_PASSWORD` reste sur le serveur, puisqu'il est fixé à la création de la base.
- Supprimer un réglage de GitHub ne l'efface pas du serveur.
- Si le serveur ne démarre pas avec les nouveaux réglages, l'ancien `.env` est rétabli.

Les parties en cours sont reprises depuis le journal par les nouvelles instances, et les joueurs sont reconnectés automatiquement.

Réglages GitHub (*Settings → Secrets and variables → Actions*) :

| Nom | Type | Valeur |
|-----|------|--------|
| `DEPLOY_SSH_KEY` | secret | Clé privée de la CI |
| `DEPLOY_HOST` | variable | Adresse du serveur |
| `DEPLOY_KNOWN_HOSTS` | variable | Clé d'hôte du serveur (`<adresse> ssh-ed25519 …`) |
| `VITE_API_URL` | variable | Adresse de l'API pour le client : `https://<COINCHE_DOMAINE>` |

### Installer un serveur

```bash
# Docker installé, DNS des deux domaines vers le serveur ; en root, depuis une copie de deploy/ :
sh preparer-serveur.sh "<clé publique de la CI>"
vi /opt/coinchenet/.env      # domaines, mot de passe Postgres, identifiants OAuth
cd /opt/coinchenet && sudo -u deploiement docker compose up -d
```

### Revenir à une version

```bash
sudo -u deploiement coinchenet-deployer api <commit de master>
cd /opt/coinchenet/web && sudo -u deploiement ln -sfn versions/<commit> courant
```

Exploitation :
- **Métriques** : port 9090, non exposé (`/metrics`), à collecter depuis le réseau Docker.
- **Journaux** : JSON sur la sortie standard.
- **Sauvegardes** : `docker compose exec postgres pg_dump -U coinche coinche | gzip > coinche-$(date +%F).sql.gz`.
