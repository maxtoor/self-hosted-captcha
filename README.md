# Self-hosted CAPTCHA

Servizio CAPTCHA self-hosted con API REST, frontend demo e configurazione Docker orientata alla produzione.

## Indice rapido

- [Panoramica](#panoramica)
- [Architettura](#architettura)
- [Avvio rapido](#avvio-rapido)
- [API](#api)
- [Configurazione](#configurazione)
- [Note operative](#note-operative)
- [Documentazione aggiuntiva](#documentazione-aggiuntiva)

## Panoramica

L'app genera CAPTCHA SVG lato server, salva temporaneamente la soluzione su uno store configurabile e verifica la risposta tramite API.

Flusso standard:

1. Il frontend chiama `GET /api/captcha/new`
2. Il servizio restituisce `id`, `expiresAt` e `svg`
3. L'utente compila il CAPTCHA
4. Il frontend o il backend chiamano `POST /api/captcha/verify`
5. Il CAPTCHA viene invalidato subito dopo la verifica

## Migliorie di produzione

- storage Redis per supportare restart e piu' istanze del servizio
- header di sicurezza HTTP con `helmet`
- rate limiting su creazione e verifica CAPTCHA
- endpoint `/health` e `/ready`
- CORS configurabile tramite variabili ambiente
- container non-root e restart policy Docker

## Architettura

Componenti principali:

- `src/server.js`: bootstrap HTTP, routing, sicurezza e lifecycle del processo
- `src/config.js`: parsing e validazione della configurazione runtime
- `src/store.js`: adapter storage `memory` o `redis`
- `src/rate-limit.js`: rate limiting in memoria per IP
- `public/index.html`: demo frontend locale
- `docker-compose.yml`: stack locale con app + Redis

## Avvio rapido

### Con Docker

```bash
cp .env.example .env
docker compose up --build -d
```

Il servizio applicativo risponde su `http://localhost:3100`.

Controlli utili:

```bash
curl http://localhost:3100/health
curl http://localhost:3100/ready
```

### In locale senza Docker

Per sviluppo locale puoi ancora usare lo storage in memoria:

```bash
npm install
CAPTCHA_STORE=memory npm start
```

## Deploy di base

Per un deploy semplice ma realistico:

1. Imposta `ALLOWED_ORIGINS` con il dominio reale del frontend
2. Tieni `CAPTCHA_STORE=redis`
3. Metti l'app dietro un reverse proxy con HTTPS
4. Esponi solo il proxy verso internet
5. Usa `/ready` per health check e restart automatici

Guida piu' completa in [docs/deployment.md](/Users/master/Desktop/capcha/docs/deployment.md).

## API

### `GET /api/captcha/new`

Risposta:

```json
{
  "id": "uuid",
  "expiresAt": 1710000000000,
  "svg": "<svg>...</svg>"
}
```

### `POST /api/captcha/verify`

Body:

```json
{
  "captchaId": "uuid",
  "answer": "abc123"
}
```

Risposta:

```json
{
  "ok": true,
  "message": "Verifica completata."
}
```

### `GET /health`

Liveness probe del servizio.

### `GET /ready`

Readiness probe con check del backend di storage.

Esempi d'integrazione in [docs/integration.md](/Users/master/Desktop/capcha/docs/integration.md).

## Configurazione

- `PORT`: porta HTTP del servizio
- `HOST`: host di bind del server
- `NODE_ENV`: ambiente applicativo
- `CAPTCHA_STORE`: `memory` oppure `redis`
- `REDIS_URL`: URL Redis usato quando `CAPTCHA_STORE=redis`
- `CAPTCHA_TTL_MS`: durata del CAPTCHA in millisecondi
- `CAPTCHA_LENGTH`: lunghezza del CAPTCHA, da 4 a 8
- `CAPTCHA_NOISE`: numero di linee di disturbo nello SVG
- `REQUEST_BODY_LIMIT`: limite massimo del body JSON
- `ALLOWED_ORIGINS`: lista separata da virgole delle origin abilitate via CORS
- `RATE_LIMIT_CREATE_WINDOW_MS`: finestra del rate limit per `GET /api/captcha/new`
- `RATE_LIMIT_CREATE_MAX`: massimo richieste per IP nella finestra di creazione
- `RATE_LIMIT_VERIFY_WINDOW_MS`: finestra del rate limit per `POST /api/captcha/verify`
- `RATE_LIMIT_VERIFY_MAX`: massimo tentativi per IP nella finestra di verifica

File esempio: [.env.example](/Users/master/Desktop/capcha/.env.example)

## Note operative

- Ogni CAPTCHA viene invalidato dopo una verifica, anche se errata.
- Se WordPress o un altro frontend gira in un container separato, imposta `ALLOWED_ORIGINS` e l'URL del servizio in modo coerente con la rete Docker.
- Per un deployment internet-facing il passo successivo naturale e' mettere il servizio dietro Nginx o Traefik con HTTPS e logging centralizzato.

## Documentazione aggiuntiva

- [docs/deployment.md](/Users/master/Desktop/capcha/docs/deployment.md): deploy, reverse proxy, checklist pre-release
- [docs/integration.md](/Users/master/Desktop/capcha/docs/integration.md): esempi d'integrazione frontend/backend
- [docs/troubleshooting.md](/Users/master/Desktop/capcha/docs/troubleshooting.md): problemi comuni e verifiche rapide
