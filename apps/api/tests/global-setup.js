"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = globalSetup;
/**
 * Runs once before the suite: rebuilds the test schema from migrations
 * (also proves every migration's down() and up() work).
 */
async function globalSetup() {
    const dbName = process.env.DB_NAME ?? "";
    if (!dbName.endsWith("_test")) {
        throw new Error(`Refusing to run tests against "${dbName}". DB_NAME must end with "_test".`);
    }
    const { migrator } = await import("../src/database/migrator.js");
    const { sequelize } = await import("../src/database/sequelize.js");
    try {
        await migrator.down({ to: 0 });
        await migrator.up();
    }
    finally {
        await sequelize.close();
    }
}
