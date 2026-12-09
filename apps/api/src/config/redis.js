"use strict";
const { Redis } = require("@upstash/redis");
const { env } = require("./env.js");

let singletonClient = null;

function isRedisConfigured() {
  return Boolean(
    env.REDIS_ENABLED &&
      env.UPSTASH_REDIS_REST_URL &&
      env.UPSTASH_REDIS_REST_TOKEN,
  );
}

function getRedisClient() {
  if (!isRedisConfigured()) return null;
  if (!singletonClient) {
    singletonClient = new Redis({
      url: env.UPSTASH_REDIS_REST_URL,
      token: env.UPSTASH_REDIS_REST_TOKEN,
    });
  }
  return singletonClient;
}

async function checkRedisHealth() {
  const client = getRedisClient();
  if (!client) {
    return { enabled: false, ok: true, latencyMs: null };
  }
  const start = Date.now();
  try {
    await client.ping();
    return { enabled: true, ok: true, latencyMs: Date.now() - start };
  } catch {
    return { enabled: true, ok: false, latencyMs: Date.now() - start };
  }
}

module.exports = {
  isRedisConfigured,
  getRedisClient,
  checkRedisHealth,
};
