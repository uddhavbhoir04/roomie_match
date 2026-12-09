"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.jwtSettings = void 0;
exports.signAccessToken = signAccessToken;
exports.verifyAccessToken = verifyAccessToken;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_js_1 = require("../config/env.js");
const app_error_js_1 = require("./app-error.js");
const ISSUER = "roomiematch-api";
const AUDIENCE = "roomiematch-app";
const ALGORITHM = "HS256";
function signAccessToken(publicId) {
    const token = jsonwebtoken_1.default.sign({ typ: "access" }, env_js_1.env.JWT_ACCESS_SECRET, {
        algorithm: ALGORITHM,
        subject: publicId,
        issuer: ISSUER,
        audience: AUDIENCE,
        expiresIn: env_js_1.env.ACCESS_TOKEN_TTL_SECONDS,
    });
    return { token, expiresIn: env_js_1.env.ACCESS_TOKEN_TTL_SECONDS };
}
/** Verifies signature, algorithm, issuer, audience and expiry. Throws AppError(401) on failure. */
function verifyAccessToken(token) {
    try {
        const payload = jsonwebtoken_1.default.verify(token, env_js_1.env.JWT_ACCESS_SECRET, {
            algorithms: [ALGORITHM],
            issuer: ISSUER,
            audience: AUDIENCE,
        });
        if (typeof payload !== "object" || payload.typ !== "access" || typeof payload.sub !== "string") {
            throw new jsonwebtoken_1.default.JsonWebTokenError("Unexpected token payload");
        }
        return { sub: payload.sub, typ: "access" };
    }
    catch (error) {
        if (error instanceof jsonwebtoken_1.default.TokenExpiredError) {
            throw app_error_js_1.AppError.unauthorized("Access token has expired", "AUTH_TOKEN_EXPIRED");
        }
        throw app_error_js_1.AppError.unauthorized("Access token is invalid", "AUTH_TOKEN_INVALID");
    }
}
/** Exposed for tests only (e.g. minting an already-expired token). */
exports.jwtSettings = { ISSUER, AUDIENCE, ALGORITHM };
