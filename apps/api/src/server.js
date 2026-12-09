"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_http_1 = require("node:http");
const env_js_1 = require("./config/env.js");
const logger_js_1 = require("./config/logger.js");
const sequelize_js_1 = require("./database/sequelize.js");
const app_js_1 = require("./app.js");
const index_js_1 = require("./socket/index.js");
async function main() {
    await (0, sequelize_js_1.connectDatabase)();
    const app = (0, app_js_1.createApp)();
    const httpServer = (0, node_http_1.createServer)(app);
    const io = (0, index_js_1.initSocketServer)(httpServer);
    const server = httpServer.listen(env_js_1.env.PORT, () => {
        logger_js_1.logger.info({ port: env_js_1.env.PORT, env: env_js_1.env.NODE_ENV }, `RoomieMatch API listening on http://localhost:${env_js_1.env.PORT}`);
    });
    const shutdown = (signal) => {
        logger_js_1.logger.info({ signal }, "Shutting down");
        io.close();
        server.close(async () => {
            await (0, sequelize_js_1.disconnectDatabase)().catch(() => undefined);
            process.exit(0);
        });
        setTimeout(() => process.exit(1), 10_000).unref();
    };
    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("unhandledRejection", (reason) => logger_js_1.logger.error({ reason }, "Unhandled promise rejection"));
}
main().catch((error) => {
    logger_js_1.logger.fatal({ err: error }, "Failed to start server");
    process.exit(1);
});
