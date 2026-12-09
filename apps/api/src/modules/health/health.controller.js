"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDatabaseHealth = exports.getHealth = void 0;
const { checkRedisHealth } = require("../../config/redis.js");
const sequelize_js_1 = require("../../database/sequelize.js");
const api_response_js_1 = require("../../utils/api-response.js");
const getHealth = (_req, res) => {
    (0, api_response_js_1.sendSuccess)(res, { message: "RoomieMatch API is running" });
};
exports.getHealth = getHealth;
const getDatabaseHealth = async (req, res) => {
    const [db, redis] = await Promise.all([
        (0, sequelize_js_1.checkDatabase)(),
        checkRedisHealth(),
    ]);
    if (!db.ok) {
        (0, api_response_js_1.sendError)(res, 503, {
            code: "SERVICE_UNAVAILABLE",
            message: "Database is unreachable",
            requestId: typeof req.id === "string" ? req.id : undefined,
        });
        return;
    }
    (0, api_response_js_1.sendSuccess)(res, {
        message: "Database is reachable",
        data: { database: "up", latencyMs: db.latencyMs, redis },
    });
};
exports.getDatabaseHealth = getDatabaseHealth;
