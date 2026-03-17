# Troubleshooting

## Il CAPTCHA non si carica

Controlli:

```bash
docker compose ps
curl http://localhost:3100/health
curl http://localhost:3100/ready
```

Cause comuni:

- il container non e' partito
- la porta host non e' quella attesa
- `ALLOWED_ORIGINS` non include il frontend
- il frontend sta chiamando l'URL sbagliato

## `/ready` fallisce

Probabile problema di storage:

- Redis non e' raggiungibile
- `REDIS_URL` non e' corretto
- il servizio Redis non e' healthy

Verifiche:

```bash
docker compose logs -f redis
docker compose logs -f captcha
```

## Risposta `429 Too Many Requests`

Il rate limit sta bloccando troppe richieste da uno stesso IP.

Valuta queste variabili:

- `RATE_LIMIT_CREATE_WINDOW_MS`
- `RATE_LIMIT_CREATE_MAX`
- `RATE_LIMIT_VERIFY_WINDOW_MS`
- `RATE_LIMIT_VERIFY_MAX`

## Il frontend vede errori CORS

Controlla che `ALLOWED_ORIGINS` contenga l'origin esatto, inclusi protocollo e porta.

Esempi:

- `http://localhost:3000`
- `https://app.example.com`

## WordPress o altri container non raggiungono il servizio

Tra container, `localhost` indica il container stesso e non l'host Docker.

Usa:

- il nome del servizio Docker
- un reverse proxy interno
- oppure un hostname interno raggiungibile dalla rete del container

## Reset rapido dell'ambiente

```bash
docker compose down
docker compose up --build -d
docker compose ps
```
