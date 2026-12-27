export UID := $(shell id -u)
export GID := $(shell id -g)

COMPOSE := docker compose
OUTILS := $(COMPOSE) run --rm outils
OUTILS_WEB := $(COMPOSE) run --rm outils-web
GO_PAQUETS := ./...
VITE_API_URL ?=

.PHONY: help up up-serveur down logs build test test-race test-integration test-coverage lint fmt tidy simulate migrate web-install web-qualite web-dist web-build

help: ## Affiche cette aide
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2}'

up: web/node_modules ## Démarre tout : client sur http://localhost:5173, serveur sur http://localhost:8080
	$(COMPOSE) up -d --build --wait web

up-serveur: ## Démarre Postgres, Redis et le serveur, sans le client
	$(COMPOSE) up -d --build --wait serveur

down: ## Arrête la stack
	$(COMPOSE) down

logs: ## Suit les logs du serveur et du client
	$(COMPOSE) logs -f serveur web

build: ## Construit l'image Docker de production du serveur
	docker build -t coinchenet:local .

test: ## Tests unitaires (sans base de données)
	$(OUTILS) go test $(GO_PAQUETS)

test-race: ## Tests unitaires avec le détecteur de concurrence
	$(OUTILS) go test -race $(GO_PAQUETS)

test-integration: ## Tests d'intégration contre Postgres et Redis
	$(COMPOSE) up -d --wait postgres redis
	$(OUTILS) go test -tags integration -count=1 -p 1 $(GO_PAQUETS)

test-coverage: ## Couverture des tests unitaires
	$(OUTILS) sh -c 'go test -coverprofile=coverage.out $(GO_PAQUETS) && go tool cover -func=coverage.out | tail -1'

lint: ## Analyse statique (golangci-lint)
	$(COMPOSE) run --rm lint golangci-lint run $(GO_PAQUETS)

fmt: ## Formate le code
	$(COMPOSE) run --rm lint golangci-lint fmt $(GO_PAQUETS)

tidy: ## Met à jour go.mod / go.sum
	$(OUTILS) go mod tidy

simulate: ## Fait jouer des parties entre bots (N=1000 par défaut)
	$(OUTILS) go run ./cmd/coinchenet simuler -parties $${N:-1000}

migrate: ## Applique les migrations sur la base de la stack
	$(COMPOSE) run --rm serveur migrer

web/node_modules: web/package-lock.json
	$(OUTILS_WEB) npm ci
	@touch web/node_modules

web-install: ## Client : réinstalle les dépendances (npm ci)
	$(OUTILS_WEB) npm ci

web-qualite: web/node_modules ## Client : types, lint et tests
	$(OUTILS_WEB) npm run qualite

web-dist: web/node_modules ## Client : construit dans web/dist/
	$(OUTILS_WEB) npm run build

web-build: ## Client : construit son image Docker (VITE_API_URL=… si l'API est sur un autre domaine)
	docker build -t coincheweb:local --build-arg VITE_API_URL=$(VITE_API_URL) web
