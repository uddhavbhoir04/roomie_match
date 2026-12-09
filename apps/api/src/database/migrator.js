"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seeder = exports.migrator = void 0;
const umzug_1 = require("umzug");
const logger_js_1 = require("../config/logger.js");
const index_js_1 = require("./migrations/index.js");
const index_js_2 = require("./seeders/index.js");
const sequelize_js_1 = require("./sequelize.js");
const umzugLogger = {
    info: (msg) => logger_js_1.logger.info(msg, "migration"),
    warn: (msg) => logger_js_1.logger.warn(msg, "migration"),
    error: (msg) => logger_js_1.logger.error(msg, "migration"),
    debug: (msg) => logger_js_1.logger.debug(msg, "migration"),
};
const queryInterface = sequelize_js_1.sequelize.getQueryInterface();
/** Schema migrations, tracked in the `SequelizeMeta` table (same table sequelize-cli uses). */
exports.migrator = new umzug_1.Umzug({
    migrations: index_js_1.migrations.map(({ name, up, down }) => ({
        name,
        up: () => up(queryInterface),
        down: () => down(queryInterface),
    })),
    context: queryInterface,
    storage: new umzug_1.SequelizeStorage({ sequelize: sequelize_js_1.sequelize, modelName: "SequelizeMeta", tableName: "SequelizeMeta" }),
    logger: umzugLogger,
});
/** Development seeders, tracked separately in `SequelizeData`. */
exports.seeder = new umzug_1.Umzug({
    migrations: index_js_2.seeders.map(({ name, up, down }) => ({
        name,
        up: () => up(),
        down: () => down(),
    })),
    context: queryInterface,
    // Distinct modelName is required: storages are keyed by model name, not table name.
    storage: new umzug_1.SequelizeStorage({ sequelize: sequelize_js_1.sequelize, modelName: "SequelizeData", tableName: "SequelizeData" }),
    logger: umzugLogger,
});
