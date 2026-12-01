import { SequelizeStorage, Umzug } from "umzug";

import { logger } from "../config/logger.js";
import { migrations } from "./migrations/index.js";
import { seeders } from "./seeders/index.js";
import { sequelize } from "./sequelize.js";

const umzugLogger = {
  info: (msg: Record<string, unknown>) => logger.info(msg, "migration"),
  warn: (msg: Record<string, unknown>) => logger.warn(msg, "migration"),
  error: (msg: Record<string, unknown>) => logger.error(msg, "migration"),
  debug: (msg: Record<string, unknown>) => logger.debug(msg, "migration"),
};

const queryInterface = sequelize.getQueryInterface();

/** Schema migrations, tracked in the `SequelizeMeta` table (same table sequelize-cli uses). */
export const migrator = new Umzug({
  migrations: migrations.map(({ name, up, down }) => ({
    name,
    up: () => up(queryInterface),
    down: () => down(queryInterface),
  })),
  context: queryInterface,
  storage: new SequelizeStorage({ sequelize, modelName: "SequelizeMeta", tableName: "SequelizeMeta" }),
  logger: umzugLogger,
});

/** Development seeders, tracked separately in `SequelizeData`. */
export const seeder = new Umzug({
  migrations: seeders.map(({ name, up, down }) => ({
    name,
    up: () => up(),
    down: () => down(),
  })),
  context: queryInterface,
  // Distinct modelName is required: storages are keyed by model name, not table name.
  storage: new SequelizeStorage({ sequelize, modelName: "SequelizeData", tableName: "SequelizeData" }),
  logger: umzugLogger,
});
