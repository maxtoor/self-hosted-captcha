const { createClient } = require("redis");

class MemoryCaptchaStore {
  constructor(ttlMs) {
    this.ttlMs = ttlMs;
    this.store = new Map();
    this.cleanupTimer = setInterval(() => this.cleanupExpired(), Math.max(30_000, ttlMs)).unref();
  }

  async connect() {}

  async disconnect() {
    clearInterval(this.cleanupTimer);
  }

  async save(id, entry) {
    this.store.set(id, entry);
  }

  async get(id) {
    const entry = this.store.get(id);

    if (!entry) {
      return null;
    }

    if (entry.expiresAt <= Date.now()) {
      this.store.delete(id);
      return null;
    }

    return entry;
  }

  async delete(id) {
    this.store.delete(id);
  }

  async ping() {
    return true;
  }

  cleanupExpired() {
    const now = Date.now();

    for (const [id, entry] of this.store.entries()) {
      if (entry.expiresAt <= now) {
        this.store.delete(id);
      }
    }
  }
}

class RedisCaptchaStore {
  constructor(redisUrl, ttlMs) {
    this.ttlMs = ttlMs;
    this.client = createClient({ url: redisUrl });
  }

  async connect() {
    await this.client.connect();
  }

  async disconnect() {
    if (this.client.isOpen) {
      await this.client.quit();
    }
  }

  async save(id, entry) {
    await this.client.set(`captcha:${id}`, JSON.stringify(entry), {
      PX: this.ttlMs
    });
  }

  async get(id) {
    const raw = await this.client.get(`captcha:${id}`);

    if (!raw) {
      return null;
    }

    const entry = JSON.parse(raw);

    if (entry.expiresAt <= Date.now()) {
      await this.delete(id);
      return null;
    }

    return entry;
  }

  async delete(id) {
    await this.client.del(`captcha:${id}`);
  }

  async ping() {
    return this.client.ping();
  }
}

function createCaptchaStore({ driver, redisUrl, ttlMs }) {
  if (driver === "redis") {
    return new RedisCaptchaStore(redisUrl, ttlMs);
  }

  return new MemoryCaptchaStore(ttlMs);
}

module.exports = {
  createCaptchaStore
};
