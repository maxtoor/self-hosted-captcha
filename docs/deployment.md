# Deployment Guide

## Obiettivo

Questa guida descrive un deployment semplice ma adatto a un ambiente reale per il servizio CAPTCHA.

## Requisiti

- Docker e Docker Compose disponibili sull'host
- un dominio o sottodominio dedicato, ad esempio `captcha.example.com`
- un reverse proxy come Nginx o Traefik per HTTPS

## Configurazione consigliata

1. Copia il file ambiente:

```bash
cp .env.example .env
```

2. Aggiorna almeno queste variabili:

```env
NODE_ENV=production
CAPTCHA_STORE=redis
REDIS_URL=redis://redis:6379
ALLOWED_ORIGINS=https://app.example.com
```

3. Avvia i servizi:

```bash
docker compose up --build -d
```

## Reverse Proxy

Il container dell'app ascolta internamente su `3000` e localmente viene pubblicato su `3100`.

In produzione e' consigliato:

- non esporre direttamente la porta applicativa su internet
- pubblicare solo Nginx o Traefik
- terminare TLS/HTTPS sul proxy
- inoltrare il traffico al servizio CAPTCHA interno

## Health Checks

Usa questi endpoint:

- `/health`: verifica che il processo HTTP sia vivo
- `/ready`: verifica che l'app sia pronta e che lo storage risponda

Per orchestratori o monitoraggio:

- liveness probe: `/health`
- readiness probe: `/ready`

## Sicurezza Operativa

- imposta `ALLOWED_ORIGINS` ai soli frontend autorizzati
- non usare `CAPTCHA_STORE=memory` in produzione multi-instance
- limita l'accesso a Redis alla rete interna
- usa HTTPS tra utente e reverse proxy
- monitora risposte `429` per capire se il rate limit e' adeguato

## Checklist Pre-release

- `.env` configurato per il dominio corretto
- Redis attivo e raggiungibile
- `docker compose ps` mostra i servizi `healthy`
- `/ready` risponde `{"ok":true}`
- il frontend reale riesce a caricare il CAPTCHA
- la verifica CAPTCHA funziona da un form reale
- il reverse proxy forza HTTPS

## Comandi utili

```bash
docker compose ps
docker compose logs -f captcha
docker compose logs -f redis
curl http://localhost:3100/health
curl http://localhost:3100/ready
```
