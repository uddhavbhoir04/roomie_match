"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailVerificationLimiter = exports.chatMessageLimiter = exports.loginRateLimiter = exports.discoveryActionLimiter = exports.authRateLimiter = void 0;
exports.allowSocketMessage = allowSocketMessage;
const express_rate_limit_1 = require("express-rate-limit");
const env_js_1 = require("../config/env.js");
const app_error_js_1 = require("../utils/app-error.js");
const WINDOW_MS = 15 * 60 * 1000;
const tooMany = (message) => (_req, _res, next) => next(new app_error_js_1.AppError(429, "RATE_LIMITED", message));
/**
 * In-memory stores: correct for a single API instance.
 * Move to a Redis store (rate-limit-redis) before running multiple instances.
 */
/** All /auth requests, per IP. */
exports.authRateLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: WINDOW_MS,
    limit: env_js_1.env.AUTH_RATE_LIMIT_MAX,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: tooMany("Too many requests. Please try again later."),
});
/** Like/pass, save and block actions, per authenticated user. Mount after requireAuth. */
exports.discoveryActionLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: WINDOW_MS,
    limit: env_js_1.env.DISCOVERY_ACTION_RATE_LIMIT_MAX,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => `user:${req.auth?.userId ?? (0, express_rate_limit_1.ipKeyGenerator)(req.ip ?? "unknown")}`,
    handler: tooMany("You're going a little fast. Please try again in a few minutes."),
});
/** Failed logins, per IP + email. Successful logins don't count. */
exports.loginRateLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: WINDOW_MS,
    limit: env_js_1.env.LOGIN_RATE_LIMIT_MAX,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => {
        const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase().slice(0, 254) : "";
        return `${(0, express_rate_limit_1.ipKeyGenerator)(req.ip ?? "unknown")}:${email}`;
    },
    handler: tooMany("Too many failed login attempts. Please try again in 15 minutes."),
});
const CHAT_WINDOW_MS = 60 * 1000;
/** Chat message sends per authenticated user per 1-minute window. Mount after requireAuth. */
exports.chatMessageLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: CHAT_WINDOW_MS,
    limit: env_js_1.env.CHAT_MESSAGE_RATE_LIMIT_MAX,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => `chat:${req.auth?.userId ?? (0, express_rate_limit_1.ipKeyGenerator)(req.ip ?? "unknown")}`,
    handler: tooMany("You are sending messages too quickly. Please slow down."),
});
/** Lightweight per-user sliding-window limiter for Socket.IO `message:send` events. */
const socketMessageBuckets = new Map();
function allowSocketMessage(userId) {
    const now = Date.now();
    const bucket = socketMessageBuckets.get(userId);
    if (!bucket || now >= bucket.resetAt) {
        socketMessageBuckets.set(userId, { count: 1, resetAt: now + CHAT_WINDOW_MS });
        return true;
    }
    if (bucket.count >= env_js_1.env.CHAT_MESSAGE_RATE_LIMIT_MAX) {
        return false;
    }
    bucket.count += 1;
    return true;
}
/** Resending verification emails per authenticated user per 15-minute window. */
exports.emailVerificationLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: WINDOW_MS,
    limit: env_js_1.env.EMAIL_VERIFICATION_RATE_LIMIT_MAX,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => `email-verify:${req.auth?.userId ?? (0, express_rate_limit_1.ipKeyGenerator)(req.ip ?? "unknown")}`,
    handler: tooMany("Too many verification email requests. Please wait a few minutes and try again."),
});
