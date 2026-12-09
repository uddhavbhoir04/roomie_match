"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_fs_1 = require("node:fs");
const node_util_1 = require("node:util");
const config_1 = require("vitest/config");
/**
 * Test environment: values from .env.test (if present) override these safe defaults.
 * Applied to process.env here so both globalSetup and test workers see the same config.
 */
const fileEnv = (0, node_fs_1.existsSync)(".env.test") ? (0, node_util_1.parseEnv)((0, node_fs_1.readFileSync)(".env.test", "utf8")) : {};
const testEnv = {
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    DB_NAME: "roomiematch_test",
    JWT_ACCESS_SECRET: "test-only-secret-not-for-production-use-0123456789",
    BCRYPT_ROUNDS: "4",
    LOGIN_RATE_LIMIT_MAX: "1000",
    AUTH_RATE_LIMIT_MAX: "10000",
    CORS_ORIGINS: "http://localhost:3000",
    ...fileEnv,
};
testEnv.NODE_ENV = "test";
Object.assign(process.env, testEnv);
exports.default = (0, config_1.defineConfig)({
    test: {
        environment: "node",
        include: ["tests/**/*.test.js"],
        globalSetup: ["tests/global-setup.js"],
        setupFiles: ["tests/setup.js"],
        env: testEnv,
        // Tests share one database; run files sequentially.
        fileParallelism: false,
        testTimeout: 20_000,
        hookTimeout: 60_000,
    },
});
