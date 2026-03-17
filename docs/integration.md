# Integration Guide

## Flusso consigliato

Il pattern piu' sicuro e pulito e' questo:

1. Il browser richiede un CAPTCHA con `GET /api/captcha/new`
2. Il browser mostra l'SVG e conserva `captchaId`
3. L'utente invia il form al tuo backend
4. Il tuo backend verifica il CAPTCHA con `POST /api/captcha/verify`
5. Solo se la verifica ha successo il backend processa il form

## Perche' verificare lato backend

Se verifichi solo dal browser, un client malevolo puo' aggirare piu' facilmente il flusso del form. La verifica finale dovrebbe vivere nel backend che decide se accettare o rifiutare l'azione.

## Esempio frontend minimale

```js
let captchaId = null;

async function loadCaptcha() {
  const response = await fetch("http://localhost:3100/api/captcha/new");
  const data = await response.json();

  captchaId = data.id;
  document.getElementById("captcha-image").innerHTML = data.svg;
}
```

## Esempio backend di verifica

```js
const response = await fetch("http://localhost:3100/api/captcha/verify", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    captchaId,
    answer
  })
});

const result = await response.json();

if (!result.ok) {
  throw new Error("CAPTCHA non valido");
}
```

## CORS

Se il frontend chiama direttamente il servizio CAPTCHA dal browser:

- l'origin del frontend deve essere presente in `ALLOWED_ORIGINS`
- esempio: `ALLOWED_ORIGINS=https://app.example.com`

Se invece il browser parla solo con il tuo backend e il backend parla col servizio CAPTCHA, il requisito CORS si semplifica molto.

## In Docker

Se frontend, backend o CMS vivono in container diversi:

- `localhost` spesso non e' corretto tra container
- usa il nome del servizio Docker o un hostname interno
- esempio: `http://captcha:3000` o il nome del container/proxy interno scelto nella tua rete
