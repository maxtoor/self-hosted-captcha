const express = require("express");
const helmet = require("helmet");
const path = require("path");
const crypto = require("crypto");
const svgCaptcha = require("svg-captcha");

const config = require("./config");
const { createCaptchaStore } = require("./store");
const { createRateLimiter } = require("./rate-limit");

function buildCorsMiddleware(allowedOrigins) {
  const allowAll = allowedOrigins.includes("*");

  return function corsMiddleware(req, res, next) {
    const origin = req.headers.origin;

    if (allowAll && origin) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.append("Vary", "Origin");
    } else if (origin && allowedOrigins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.append("Vary", "Origin");
    }

    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
      return res.status(204).end();
    }

    return next();
  };
}

function hashAnswer(answer) {
  return crypto.createHash("sha256").update(answer).digest();
}

function buildApp(store) {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", config.trustProxy);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" }
    })
  );
  app.use(buildCorsMiddleware(config.allowedOrigins));
  app.use(express.json({ limit: config.requestBodyLimit }));
  app.use(express.static(path.join(__dirname, "..", "public")));

  const createCaptchaLimiter = createRateLimiter({
    windowMs: config.createWindowMs,
    maxRequests: config.createMaxRequests
  });
  const verifyCaptchaLimiter = createRateLimiter({
    windowMs: config.verifyWindowMs,
    maxRequests: config.verifyMaxRequests
  });

  app.get("/health", (_req, res) => {
    res.json({
      ok: true,
      store: config.storeDriver
    });
  });

  app.get("/ready", async (_req, res, next) => {
    try {
      await store.ping();
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/captcha/new", createCaptchaLimiter, async (_req, res, next) => {
    try {
      const captcha = svgCaptcha.create({
        size: config.captchaLength,
        noise: config.captchaNoise,
        color: true,
        ignoreChars: "0Oo1Il",
        background: "#f5f7fb",
        width: 220,
        height: 90,
        fontSize: 56
      });

      const id = crypto.randomUUID();
      const expiresAt = Date.now() + config.captchaTtlMs;

      await store.save(id, {
        answerHash: hashAnswer(captcha.text.toLowerCase()).toString("hex"),
        expiresAt
      });

      res.json({
        id,
        expiresAt,
        svg: captcha.data
      });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/captcha/verify", verifyCaptchaLimiter, async (req, res, next) => {
    try {
      const { captchaId, answer } = req.body || {};

      if (!captchaId || !answer) {
        return res.status(400).json({
          ok: false,
          message: "captchaId e answer sono obbligatori."
        });
      }

      const normalizedAnswer = String(answer).trim().toLowerCase();

      if (normalizedAnswer.length > 32) {
        return res.status(400).json({
          ok: false,
          message: "Risposta CAPTCHA non valida."
        });
      }

      const storedCaptcha = await store.get(String(captchaId));

      if (!storedCaptcha) {
        return res.status(404).json({
          ok: false,
          message: "CAPTCHA non trovato o scaduto."
        });
      }

      const submittedHash = hashAnswer(normalizedAnswer);
      const storedHash = Buffer.from(storedCaptcha.answerHash, "hex");
      const isValid =
        submittedHash.length === storedHash.length &&
        crypto.timingSafeEqual(submittedHash, storedHash);

      await store.delete(String(captchaId));

      return res.json({
        ok: isValid,
        message: isValid ? "Verifica completata." : "Testo non corretto."
      });
    } catch (error) {
      next(error);
    }
  });

  app.use((error, _req, res, _next) => {
    console.error(error);

    res.status(500).json({
      ok: false,
      message: "Errore interno del server."
    });
  });

  return app;
}

async function start() {
  const store = createCaptchaStore({
    driver: config.storeDriver,
    redisUrl: config.redisUrl,
    ttlMs: config.captchaTtlMs
  });

  await store.connect();

  const app = buildApp(store);
  const server = app.listen(config.port, config.host, () => {
    console.log(
      `Self-hosted CAPTCHA listening on http://${config.host}:${config.port} using ${config.storeDriver} store`
    );
  });

  async function shutdown(signal) {
    console.log(`Received ${signal}, shutting down...`);

    server.close(async () => {
      await store.disconnect();
      process.exit(0);
    });
  }

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
