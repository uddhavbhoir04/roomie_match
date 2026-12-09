"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.optionalAuth = exports.requireAuth = void 0;
const index_js_1 = require("../models/index.js");
const app_error_js_1 = require("../utils/app-error.js");
const jwt_js_1 = require("../utils/jwt.js");
/**
 * Requires a valid `Authorization: Bearer <access token>`.
 * Verifies signature/expiry, then confirms the account still exists and is active,
 * so suspended or deleted users lose access immediately rather than at token expiry.
 */
const requireAuth = async (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header) {
        throw app_error_js_1.AppError.unauthorized("Authentication required", "AUTH_TOKEN_MISSING");
    }
    const [scheme, token, ...rest] = header.trim().split(/\s+/);
    if (scheme?.toLowerCase() !== "bearer" || !token || rest.length) {
        throw app_error_js_1.AppError.unauthorized("Authorization header must be: Bearer <token>", "AUTH_TOKEN_INVALID");
    }
    const claims = (0, jwt_js_1.verifyAccessToken)(token);
    const user = await index_js_1.User.findOne({
        where: { publicId: claims.sub },
        attributes: ["id", "publicId", "accountStatus"],
    });
    if (!user) {
        throw app_error_js_1.AppError.unauthorized("Access token is invalid", "AUTH_TOKEN_INVALID");
    }
    if (user.accountStatus !== "active") {
        throw app_error_js_1.AppError.forbidden("This account is not active", "ACCOUNT_SUSPENDED");
    }
    req.auth = { userId: user.id, publicId: user.publicId };
    next();
};
exports.requireAuth = requireAuth;
const optionalAuth = async (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header) return next();
    const [scheme, token, ...rest] = header.trim().split(/\s+/);
    if (scheme?.toLowerCase() !== "bearer" || !token || rest.length) return next();
    try {
        const claims = (0, jwt_js_1.verifyAccessToken)(token);
        const user = await index_js_1.User.findOne({
            where: { publicId: claims.sub },
            attributes: ["id", "publicId", "accountStatus", "role"],
        });
        if (user && user.accountStatus === "active") {
            req.auth = { userId: user.id, publicId: user.publicId, role: user.role };
        }
    } catch {
        // Ignore invalid optional tokens on public endpoints.
    }
    return next();
};
exports.optionalAuth = optionalAuth;
