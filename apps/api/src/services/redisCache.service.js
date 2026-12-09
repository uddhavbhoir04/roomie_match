"use strict";
const { logger } = require("../config/logger.js");
const { getRedisClient } = require("../config/redis.js");

async function getJson(key) {
  const client = getRedisClient();
  if (!client) return null;
  try {
    const raw = await client.get(key);
    if (raw === null || raw === undefined) return null;
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch (err) {
    logger.warn({ key, err: err?.message }, "Redis getJson failed; falling back to database");
    return null;
  }
}

async function setJson(key, value, ttlSeconds = 300) {
  const client = getRedisClient();
  if (!client) return false;
  try {
    await client.set(key, JSON.stringify(value), { ex: ttlSeconds });
    return true;
  } catch (err) {
    logger.warn({ key, err: err?.message }, "Redis setJson failed");
    return false;
  }
}

async function del(key) {
  const client = getRedisClient();
  if (!client) return false;
  try {
    await client.del(key);
    return true;
  } catch (err) {
    logger.warn({ key, err: err?.message }, "Redis del failed");
    return false;
  }
}

async function getOrSetJson(key, ttlSeconds, loader) {
  const cached = await getJson(key);
  if (cached !== null) {
    return { value: cached, cacheHit: true };
  }
  const fresh = await loader();
  await setJson(key, fresh, ttlSeconds);
  return { value: fresh, cacheHit: false };
}

module.exports = {
  getJson,
  setJson,
  del,
  getOrSetJson,
};
