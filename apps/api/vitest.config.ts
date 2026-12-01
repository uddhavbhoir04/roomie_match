import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

import { defineConfig } from "vitest/config";

/**
 * Test environment: values from .env.test (if present) override these safe defaults.
 * Applied to process.env here so both globalSetup and test workers see the same config.
 */
const fileEnv = existsSync(".env.test") ? parseEnv(readFileSync(".env.test", "utf8")) : {};

const testEnv: Record<string, string> = {
  NODE_ENV: "test",
  LOG_LEVEL: "silent",
  DB_NAME: "roomiematch_test",
  JWT_ACCESS_SECRET: "test-only-secret-not-for-production-use-0123456789",
  BCRYPT_ROUNDS: "4",
  LOGIN_RATE_LIMIT_MAX: "1000",
  AUTH_RATE_LIMIT_MAX: "10000",
  CORS_ORIGINS: "http://localhost:3000",
  ...(fileEnv as Record<string, string>),
};
testEnv.NODE_ENV = "test";
Object.assign(process.env, testEnv);

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: ["tests/global-setup.ts"],
    setupFiles: ["tests/setup.ts"],
    env: testEnv,
    // Tests share one database; run files sequentially.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
});
