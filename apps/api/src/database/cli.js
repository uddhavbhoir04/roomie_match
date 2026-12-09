"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Database CLI.
 *   migrate up | down | status | reset
 *   seed    up | down | status
 * Usage: tsx src/database/cli.ts migrate up   (or node dist/database/cli.js …)
 */
const env_js_1 = require("../config/env.js");
const logger_js_1 = require("../config/logger.js");
const migrator_js_1 = require("./migrator.js");
const sequelize_js_1 = require("./sequelize.js");
async function status(target) {
    const executed = (await target.executed()).map((m) => m.name);
    const pending = (await target.pending()).map((m) => m.name);
    // Always printed, regardless of LOG_LEVEL.
    process.stdout.write(`${JSON.stringify({ executed, pending }, null, 2)}\n`);
}
async function main() {
    const [group, action] = process.argv.slice(2);
    const target = group === "migrate" ? migrator_js_1.migrator : group === "seed" ? migrator_js_1.seeder : null;
    if (!target || !action) {
        throw new Error("Usage: cli.ts <migrate|seed> <up|down|status|reset>");
    }
    if (group === "seed" && env_js_1.isProduction) {
        throw new Error("Seeders insert fictional demo data and are disabled in production");
    }
    switch (action) {
        case "up":
            await target.up();
            break;
        case "down":
            await target.down();
            break;
        case "status":
            await status(target);
            break;
        case "reset":
            if (env_js_1.isProduction)
                throw new Error("reset is disabled in production");
            await target.down({ to: 0 });
            await target.up();
            break;
        default:
            throw new Error(`Unknown action "${action}"`);
    }
}
main()
    .then(async () => {
    await sequelize_js_1.sequelize.close();
})
    .catch(async (error) => {
    logger_js_1.logger.error({ err: error }, "Database command failed");
    await sequelize_js_1.sequelize.close().catch(() => undefined);
    process.exit(1);
});
