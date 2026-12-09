"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sequelize = void 0;
exports.connectDatabase = connectDatabase;
exports.checkDatabase = checkDatabase;
exports.disconnectDatabase = disconnectDatabase;
const sequelize_1 = require("sequelize");
const env_js_1 = require("../config/env.js");
const logger_js_1 = require("../config/logger.js");
/**
 * Single shared Sequelize instance. Models (Phase 2+) live in `src/modules/<domain>/*.model.ts`
 * and register themselves against this instance.
 */
exports.sequelize = new sequelize_1.Sequelize(env_js_1.env.DB_NAME, env_js_1.env.DB_USER, env_js_1.env.DB_PASSWORD, {
    host: env_js_1.env.DB_HOST,
    port: env_js_1.env.DB_PORT,
    dialect: "mysql",
    timezone: "+00:00", // store UTC; convert to IST at the edges
    logging: env_js_1.env.DB_LOGGING ? (sql) => logger_js_1.logger.debug({ sql }, "sql") : false,
    pool: { max: env_js_1.env.DB_POOL_MAX, min: 0, acquire: 30_000, idle: 10_000 },
    dialectOptions: {
        charset: "utf8mb4",
        // MySQL 8+ default auth (caching_sha2_password) needs TLS for a user's first login.
        ...(env_js_1.env.DB_SSL
            ? {
                ssl: {
                    rejectUnauthorized: env_js_1.env.DB_SSL_REJECT_UNAUTHORIZED,
                    ...(env_js_1.env.DB_SSL_CA ? { ca: env_js_1.env.DB_SSL_CA.replace(/\\n/g, "\n") } : {}),
                },
            }
            : {}),
    },
    define: {
        underscored: true, // snake_case columns: created_at, updated_at, deleted_at
        freezeTableName: true,
        charset: "utf8mb4",
        collate: "utf8mb4_0900_ai_ci",
    },
});
async function connectDatabase() {
    try {
        await exports.sequelize.authenticate();
        logger_js_1.logger.info({ host: env_js_1.env.DB_HOST, db: env_js_1.env.DB_NAME }, "MySQL connection established");
        return true;
    }
    catch (error) {
        logger_js_1.logger.warn({ err: error instanceof Error ? error.message : error }, "MySQL unavailable — API will start, /api/health/db will report the database as down");
        return false;
    }
}
async function checkDatabase() {
    const start = performance.now();
    try {
        await exports.sequelize.query("SELECT 1");
        return { ok: true, latencyMs: Math.round(performance.now() - start) };
    }
    catch {
        return { ok: false };
    }
}
async function disconnectDatabase() {
    await exports.sequelize.close();
}
