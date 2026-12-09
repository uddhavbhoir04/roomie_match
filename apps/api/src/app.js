"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const helmet_1 = __importDefault(require("helmet"));
const pino_http_1 = require("pino-http");
const env_js_1 = require("./config/env.js");
const logger_js_1 = require("./config/logger.js");
const error_handler_js_1 = require("./middlewares/error-handler.js");
const not_found_js_1 = require("./middlewares/not-found.js");
const request_id_js_1 = require("./middlewares/request-id.js");
const index_js_1 = require("./routes/index.js");
function createApp() {
    const app = (0, express_1.default)();
    app.disable("x-powered-by");
    // Number of reverse proxies in front of the API (Render = 1). Needed for correct req.ip in rate limiting.
    app.set("trust proxy", env_js_1.env.TRUST_PROXY);
    app.use((0, pino_http_1.pinoHttp)({
        logger: logger_js_1.logger,
        genReqId: request_id_js_1.genRequestId,
        quietReqLogger: true,
        autoLogging: {
            ignore: (req) => env_js_1.isTest || req.method === "OPTIONS" || req.url === "/api/health",
        },
        customLogLevel: (_req, res, err) => {
            if (err || (res.statusCode && res.statusCode >= 500)) return "error";
            if (res.statusCode && res.statusCode >= 400) return "warn";
            return "silent";
        },
        serializers: {
            req: (req) => ({ id: req.id, method: req.method, url: req.url }),
            res: (res) => ({ statusCode: res.statusCode }),
        },
    }));
    app.use((0, helmet_1.default)({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
    app.use((0, cors_1.default)({
        origin: (origin, callback) => {
            if (!origin)
                return callback(null, true);
            const normalized = origin.replace(/\/+$/, "");
            return callback(null, env_js_1.env.CORS_ORIGINS.includes(normalized));
        },
        credentials: true, // refresh-token cookie
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
        exposedHeaders: ["X-Request-Id"],
        optionsSuccessStatus: 204,
    }));
    app.use(express_1.default.json({ limit: "100kb" }));
    app.use((0, cookie_parser_1.default)());
    app.use("/api", index_js_1.apiRouter);
    app.use(not_found_js_1.notFound);
    app.use(error_handler_js_1.errorHandler);
    return app;
}
