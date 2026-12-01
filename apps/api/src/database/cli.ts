/**
 * Database CLI.
 *   migrate up | down | status | reset
 *   seed    up | down | status
 * Usage: tsx src/database/cli.ts migrate up   (or node dist/database/cli.js …)
 */
import { isProduction } from "../config/env.js";
import { logger } from "../config/logger.js";
import { migrator, seeder } from "./migrator.js";
import { sequelize } from "./sequelize.js";

async function status(target: typeof migrator) {
  const executed = (await target.executed()).map((m) => m.name);
  const pending = (await target.pending()).map((m) => m.name);
  // Always printed, regardless of LOG_LEVEL.
  process.stdout.write(`${JSON.stringify({ executed, pending }, null, 2)}\n`);
}

async function main() {
  const [group, action] = process.argv.slice(2);
  const target = group === "migrate" ? migrator : group === "seed" ? seeder : null;

  if (!target || !action) {
    throw new Error("Usage: cli.ts <migrate|seed> <up|down|status|reset>");
  }
  if (group === "seed" && isProduction) {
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
      if (isProduction) throw new Error("reset is disabled in production");
      await target.down({ to: 0 });
      await target.up();
      break;
    default:
      throw new Error(`Unknown action "${action}"`);
  }
}

main()
  .then(async () => {
    await sequelize.close();
  })
  .catch(async (error: unknown) => {
    logger.error({ err: error }, "Database command failed");
    await sequelize.close().catch(() => undefined);
    process.exit(1);
  });
