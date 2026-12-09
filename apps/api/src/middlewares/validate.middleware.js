"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = validate;
const app_error_js_1 = require("../utils/app-error.js");
const zod_errors_js_1 = require("../utils/zod-errors.js");
/**
 * Validates and normalises request input. Parsed values replace the raw ones,
 * so controllers only ever see data that passed the schema.
 * Body schemas are strict: unknown fields (e.g. an injected `userId`) are rejected.
 */
function validate(schemas) {
    return (req, _res, next) => {
        const errors = [];
        if (schemas.params) {
            const r = schemas.params.safeParse(req.params);
            if (r.success)
                req.params = r.data;
            else
                errors.push(...(0, zod_errors_js_1.zodToFieldErrors)(r.error, "params"));
        }
        if (schemas.query) {
            const r = schemas.query.safeParse(req.query ?? {});
            if (r.success)
                req.validatedQuery = r.data;
            else
                errors.push(...(0, zod_errors_js_1.zodToFieldErrors)(r.error, "query"));
        }
        if (schemas.body) {
            const r = schemas.body.safeParse(req.body ?? {});
            if (r.success)
                req.body = r.data;
            else
                errors.push(...(0, zod_errors_js_1.zodToFieldErrors)(r.error));
        }
        if (errors.length)
            return next(app_error_js_1.AppError.unprocessable("Validation failed", errors));
        next();
    };
}
