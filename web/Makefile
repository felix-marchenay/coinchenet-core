export UID := $(shell id -u)
export GID := $(shell id -g)

COMPOSE := docker compose
OUTILS := $(COMPOSE) run --rm outils
IMAGE ?= coincheweb:local
VITE_API_URL ?=

.PHONY: help install up down logs typecheck lint test qualite dist build

help: ## Affiche cette aide
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'

node_modules: package-lock.json
	$(OUTILS) npm ci
	@touch node_modules

install: ## Réinstalle les dépendances (npm ci)
	$(OUTILS) npm ci

up: node_modules ## Lance le client sur http://localhost:5173 (le serveur de jeu doit tourner)
	$(COMPOSE) up -d --wait web

down: ## Arrête le client
	$(COMPOSE) down

logs: ## Suit les logs de Vite
	$(COMPOSE) logs -f web

typecheck: node_modules ## Vérification des types (tsc)
	$(OUTILS) npm run typecheck

lint: node_modules ## Analyse statique (ESLint)
	$(OUTILS) npm run lint

test: node_modules ## Tests unitaires (Vitest)
	$(OUTILS) npm run test

qualite: node_modules ## Types, lint et tests
	$(OUTILS) npm run qualite

dist: node_modules ## Construit le client dans dist/ (à copier dans deploy/web du serveur)
	$(OUTILS) npm run build

build: ## Construit l'image de production (VITE_API_URL=… si l'API est sur un autre domaine)
	docker build -t $(IMAGE) --build-arg VITE_API_URL=$(VITE_API_URL) .
