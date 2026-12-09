"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAllowedOrigin = void 0;
const env_js_1 = require("../config/env.js");
const app_error_js_1 = require("../utils/app-error.js");
/**
 * CSRF defence for endpoints authenticated by the refresh-token cookie.
 * Browsers always send Origin on cross-site POSTs; reject any origin not on the allowlist.
 * Requests without Origin (curl, mobile apps, server-to-server) are allowed.
 */
const requireAllowedOrigin = (req, _res, next) => {
    const origin = req.headers.origin?.replace(/\/+$/, "");
    if (origin && !env_js_1.env.CORS_ORIGINS.includes(origin)) {
        throw app_error_js_1.AppError.forbidden("Request origin is not allowed", "ORIGIN_NOT_ALLOWED");
    }
    next();
};
exports.requireAllowedOrigin = requireAllowedOrigin;
