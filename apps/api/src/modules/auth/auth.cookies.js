"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REFRESH_COOKIE_NAME = void 0;
exports.setRefreshCookie = setRefreshCookie;
exports.clearRefreshCookie = clearRefreshCookie;
const env_js_1 = require("../../config/env.js");
exports.REFRESH_COOKIE_NAME = "rm_refresh";
/** Scoped to the auth routes so the refresh token is never sent with ordinary API calls. */
function baseOptions() {
    return {
        httpOnly: true,
        secure: env_js_1.env.COOKIE_SECURE,
        sameSite: env_js_1.env.COOKIE_SAMESITE,
        path: "/api/v1/auth",
        ...(env_js_1.env.COOKIE_DOMAIN ? { domain: env_js_1.env.COOKIE_DOMAIN } : {}),
    };
}
function setRefreshCookie(res, token) {
    res.cookie(exports.REFRESH_COOKIE_NAME, token, {
        ...baseOptions(),
        maxAge: env_js_1.env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
    });
}
function clearRefreshCookie(res) {
    res.clearCookie(exports.REFRESH_COOKIE_NAME, baseOptions());
}
