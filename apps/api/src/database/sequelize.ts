import { Sequelize } from "sequelize";

import { env } from "../config/env.js";
import { logger } from "../config/logger.js";

/**
 * Single shared Sequelize instance. Models (Phase 2+) live in `src/modules/<domain>/*.model.ts`
 * and register themselves against this instance.
 */
export const sequelize = new Sequelize(env.DB_NAME, env.DB_USER, env.DB_PASSWORD, {
  host: env.DB_HOST,
  port: env.DB_PORT,
  dialect: "mysql",
  timezone: "+00:00", // store UTC; convert to IST at the edges
  logging: env.DB_LOGGING ? (sql) => logger.debug({ sql }, "sql") : false,
  pool: { max: env.DB_POOL_MAX, min: 0, acquire: 30_000, idle: 10_000 },
  dialectOptions: {
    charset: "utf8mb4",
    // MySQL 8+ default auth (caching_sha2_password) needs TLS for a user's first login.
    ...(env.DB_SSL
      ? {
          ssl: {
            rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED,
            ...(env.DB_SSL_CA ? { ca: env.DB_SSL_CA.replace(/\\n/g, "\n") } : {}),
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

export async function connectDatabase(): Promise<boolean> {
  try {
    await sequelize.authenticate();
    logger.info({ host: env.DB_HOST, db: env.DB_NAME }, "MySQL connection established");
    return true;
  } catch (error) {
    logger.warn(
      { err: error instanceof Error ? error.message : error },
      "MySQL unavailable — API will start, /api/health/db will report the database as down",
    );
    return false;
  }
}

export async function checkDatabase(): Promise<{ ok: boolean; latencyMs?: number }> {
  const start = performance.now();
  try {
    await sequelize.query("SELECT 1");
    return { ok: true, latencyMs: Math.round(performance.now() - start) };
  } catch {
    return { ok: false };
  }
}

export async function disconnectDatabase(): Promise<void> {
  await sequelize.close();
}
