function createRateLimiter({ windowMs, maxRequests }) {
  const bucket = new Map();

  setInterval(() => {
    const now = Date.now();

    for (const [key, entry] of bucket.entries()) {
      if (entry.expiresAt <= now) {
        bucket.delete(key);
      }
    }
  }, Math.max(windowMs, 30_000)).unref();

  return function rateLimiter(req, res, next) {
    const key = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const entry = bucket.get(key);

    if (!entry || entry.expiresAt <= now) {
      bucket.set(key, {
        count: 1,
        expiresAt: now + windowMs
      });

      return next();
    }

    if (entry.count >= maxRequests) {
      return res.status(429).json({
        ok: false,
        message: "Troppi tentativi. Riprova tra poco."
      });
    }

    entry.count += 1;
    return next();
  };
}

module.exports = {
  createRateLimiter
};
