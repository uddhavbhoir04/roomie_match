"use strict";
const { describe, expect, it, vi } = require("vitest");
const { checkRedisHealth, isRedisConfigured } = require("../src/config/redis.js");
const { del, getOrSetJson } = require("../src/services/redisCache.service.js");
const { membershipActivePlansKey } = require("../src/utils/redisKeys.js");

describe("Phase 8C Upstash Redis Cache", () => {
  it("builds predictable prefixed cache keys", () => {
    expect(membershipActivePlansKey()).toBe("roomiematch:membership:plans:active");
  });

  it("falls back cleanly to loader when Redis is disabled", async () => {
    expect(isRedisConfigured()).toBe(false);
    const health = await checkRedisHealth();
    expect(health).toEqual({ enabled: false, ok: true, latencyMs: null });

    const loader = vi.fn(async () => [{ planCode: "FREE" }]);
    const res = await getOrSetJson(membershipActivePlansKey(), 300, loader);
    expect(res.cacheHit).toBe(false);
    expect(res.value).toEqual([{ planCode: "FREE" }]);
    expect(loader).toHaveBeenCalledTimes(1);

    expect(await del(membershipActivePlansKey())).toBe(false);
  });
});
