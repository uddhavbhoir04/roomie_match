"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
const pino_1 = require("pino");
const env_js_1 = require("./env.js");
exports.logger = (0, pino_1.pino)({
    level: env_js_1.env.LOG_LEVEL,
    base: { service: "roomiematch-api" },
    redact: {
        paths: ["req.headers.authorization", "req.headers.cookie", "*.password", "*.token"],
        censor: "[redacted]",
    },
    ...(env_js_1.isProduction
        ? {}
        : {
            transport: {
                target: "pino-pretty",
                options: { colorize: true, translateTime: "SYS:HH:MM:ss", ignore: "pid,hostname,service" },
            },
        }),
});
