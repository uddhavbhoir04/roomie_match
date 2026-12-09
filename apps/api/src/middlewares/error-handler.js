"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = void 0;
const sequelize_1 = require("sequelize");
const zod_1 = require("zod");
const env_js_1 = require("../config/env.js");
const app_error_js_1 = require("../utils/app-error.js");
const api_response_js_1 = require("../utils/api-response.js");
const zod_errors_js_1 = require("../utils/zod-errors.js");
const toCamel = (s) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
/** Centralised error handler — the only place that turns errors into HTTP responses. */
const errorHandler = (err, req, res, _next) => {
    const requestId = typeof req.id === "string" ? req.id : undefined;
    if (err instanceof app_error_js_1.AppError) {
        if (err.statusCode >= 500)
            req.log?.error({ err }, err.message);
        return (0, api_response_js_1.sendError)(res, err.statusCode, { code: err.code, message: err.message, errors: err.errors, requestId });
    }
    if (err instanceof zod_1.ZodError) {
        return (0, api_response_js_1.sendError)(res, 422, {
            code: "VALIDATION_ERROR",
            message: "Validation failed",
            errors: (0, zod_errors_js_1.zodToFieldErrors)(err),
            requestId,
        });
    }
    // Unique-key races that slipped past service-level checks. Never echo the offending value.
    if (err instanceof sequelize_1.UniqueConstraintError) {
        return (0, api_response_js_1.sendError)(res, 409, {
            code: "CONFLICT",
            message: "A record with these details already exists",
            errors: err.errors.map((e) => ({ field: e.path ? toCamel(e.path) : null, message: "Already in use" })),
            requestId,
        });
    }
    if (err instanceof sequelize_1.ForeignKeyConstraintError) {
        req.log?.warn({ err }, "Foreign key violation");
        return (0, api_response_js_1.sendError)(res, 409, { code: "CONFLICT", message: "Related record not found or still in use", requestId });
    }
    if (err instanceof sequelize_1.ValidationError) {
        return (0, api_response_js_1.sendError)(res, 422, {
            code: "VALIDATION_ERROR",
            message: "Validation failed",
            errors: err.errors.map((e) => ({ field: e.path ? toCamel(e.path) : null, message: e.message })),
            requestId,
        });
    }
    if (err instanceof sequelize_1.ConnectionError) {
        req.log?.error({ err }, "Database connection error");
        return (0, api_response_js_1.sendError)(res, 503, { code: "SERVICE_UNAVAILABLE", message: "Service temporarily unavailable", requestId });
    }
    // Body parser errors from express.json()
    if (err && typeof err === "object" && "type" in err) {
        if (err.type === "entity.parse.failed") {
            return (0, api_response_js_1.sendError)(res, 400, { code: "BAD_REQUEST", message: "Malformed JSON body", requestId });
        }
        if (err.type === "entity.too.large") {
            return (0, api_response_js_1.sendError)(res, 413, { code: "PAYLOAD_TOO_LARGE", message: "Request body too large", requestId });
        }
    }
    req.log?.error({ err }, "Unhandled error");
    return (0, api_response_js_1.sendError)(res, 500, {
        code: "INTERNAL_ERROR",
        message: env_js_1.isProduction ? "Something went wrong" : err instanceof Error ? err.message : String(err),
        requestId,
    });
};
exports.errorHandler = errorHandler;
