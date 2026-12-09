"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailVerificationStatus = exports.verifyEmail = exports.sendVerificationEmail = exports.logout = exports.me = exports.refresh = exports.login = exports.register = void 0;
const env_js_1 = require("../../config/env.js");
const api_response_js_1 = require("../../utils/api-response.js");
const auth_cookies_js_1 = require("./auth.cookies.js");
const authService = __importStar(require("./auth.service.js"));
const emailVerificationService = require("./email-verification.service.js");
const clientMeta = (req) => ({ ip: req.ip, userAgent: req.get("user-agent") });
const readRefreshCookie = (req) => {
    const value = req.cookies?.[auth_cookies_js_1.REFRESH_COOKIE_NAME];
    return typeof value === "string" && value.length > 0 && value.length <= 128 ? value : undefined;
};
function respondWithSession(res, status, message, result) {
    const { refreshToken, ...session } = result;
    (0, auth_cookies_js_1.setRefreshCookie)(res, refreshToken);
    res.setHeader("Cache-Control", "no-store");
    (0, api_response_js_1.sendSuccess)(res, { status, message, data: session });
}
const register = async (req, res) => {
    const result = await authService.register(req.body, clientMeta(req));
    respondWithSession(res, 201, "Account created successfully", result);
};
exports.register = register;
const login = async (req, res) => {
    const result = await authService.login(req.body, clientMeta(req));
    respondWithSession(res, 200, "Logged in successfully", result);
};
exports.login = login;
const refresh = async (req, res) => {
    try {
        const result = await authService.refresh(readRefreshCookie(req), clientMeta(req));
        respondWithSession(res, 200, "Session refreshed", result);
    }
    catch (error) {
        (0, auth_cookies_js_1.clearRefreshCookie)(res);
        throw error;
    }
};
exports.refresh = refresh;
const me = async (req, res) => {
    const user = await authService.getMe(req.auth.userId);
    (0, api_response_js_1.sendSuccess)(res, { message: "Authenticated user fetched successfully", data: { user } });
};
exports.me = me;
const logout = async (req, res) => {
    const { sessionRevoked } = await authService.logout(readRefreshCookie(req));
    (0, auth_cookies_js_1.clearRefreshCookie)(res);
    (0, api_response_js_1.sendSuccess)(res, {
        message: "Logged out successfully",
        data: {
            sessionRevoked,
            // Stateless JWTs cannot be revoked server-side; be explicit about it.
            note: `The refresh session has been revoked. Any access token already issued remains valid until it expires (at most ${Math.round(env_js_1.env.ACCESS_TOKEN_TTL_SECONDS / 60)} minutes); discard it on the client.`,
        },
    });
};
exports.logout = logout;
const sendVerificationEmail = async (req, res) => {
    const data = await emailVerificationService.sendVerificationEmail(req.auth.userId);
    const message = data.alreadyVerified ? "Email is already verified" : "Verification email sent";
    (0, api_response_js_1.sendSuccess)(res, { message, data });
};
exports.sendVerificationEmail = sendVerificationEmail;
const verifyEmail = async (req, res) => {
    const data = await emailVerificationService.verifyEmail(req.body.token);
    (0, api_response_js_1.sendSuccess)(res, { message: "Email verified successfully", data });
};
exports.verifyEmail = verifyEmail;
const emailVerificationStatus = async (req, res) => {
    const data = await emailVerificationService.getEmailVerificationStatus(req.auth.userId);
    (0, api_response_js_1.sendSuccess)(res, { message: "Email verification status fetched successfully", data });
};
exports.emailVerificationStatus = emailVerificationStatus;
