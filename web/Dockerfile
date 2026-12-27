# syntax=docker/dockerfile:1

FROM node:22.22.1-trixie-slim AS construction
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY . .
# Adresse de l'API, seulement si elle n'est pas servie sur le même domaine que le client.
ARG VITE_API_URL=
RUN npm run build

# Fichiers statiques servis par Caddy, sans root, sur le port 8080.
FROM caddy:2.11.9-alpine
COPY docker/Caddyfile /etc/caddy/Caddyfile
COPY --from=construction /app/dist /srv
ENV XDG_CONFIG_HOME=/tmp/caddy XDG_DATA_HOME=/tmp/caddy
USER 65534:65534
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
