function parseInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10);

  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseList(value) {
  if (!value) {
    return [];
  }

  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

const config = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: parseInteger(process.env.PORT, 3000),
  host: process.env.HOST || "0.0.0.0",
  captchaTtlMs: parseInteger(process.env.CAPTCHA_TTL_MS, 5 * 60 * 1000),
  captchaLength: parseInteger(process.env.CAPTCHA_LENGTH, 6),
  captchaNoise: parseInteger(process.env.CAPTCHA_NOISE, 3),
  requestBodyLimit: process.env.REQUEST_BODY_LIMIT || "10kb",
  allowedOrigins: parseList(process.env.ALLOWED_ORIGINS),
  trustProxy: process.env.TRUST_PROXY || "loopback",
  storeDriver: process.env.CAPTCHA_STORE || "memory",
  redisUrl: process.env.REDIS_URL || "redis://redis:6379",
  createWindowMs: parseInteger(process.env.RATE_LIMIT_CREATE_WINDOW_MS, 60_000),
  createMaxRequests: parseInteger(process.env.RATE_LIMIT_CREATE_MAX, 30),
  verifyWindowMs: parseInteger(process.env.RATE_LIMIT_VERIFY_WINDOW_MS, 60_000),
  verifyMaxRequests: parseInteger(process.env.RATE_LIMIT_VERIFY_MAX, 60)
};

if (config.captchaLength < 4 || config.captchaLength > 8) {
  throw new Error("CAPTCHA_LENGTH deve essere compreso tra 4 e 8.");
}

if (config.captchaTtlMs < 30_000) {
  throw new Error("CAPTCHA_TTL_MS deve essere almeno 30000.");
}

if (!["memory", "redis"].includes(config.storeDriver)) {
  throw new Error("CAPTCHA_STORE deve essere 'memory' oppure 'redis'.");
}

module.exports = config;
