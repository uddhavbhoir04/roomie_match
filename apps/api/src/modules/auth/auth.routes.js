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
exports.authRouter = void 0;
const express_1 = require("express");
const auth_middleware_js_1 = require("../../middlewares/auth.middleware.js");
const origin_check_middleware_js_1 = require("../../middlewares/origin-check.middleware.js");
const rate_limit_middleware_js_1 = require("../../middlewares/rate-limit.middleware.js");
const validate_middleware_js_1 = require("../../middlewares/validate.middleware.js");
const controller = __importStar(require("./auth.controller.js"));
const auth_validator_js_1 = require("./auth.validator.js");
exports.authRouter = (0, express_1.Router)();
exports.authRouter.use(rate_limit_middleware_js_1.authRateLimiter);
exports.authRouter.post("/register", (0, validate_middleware_js_1.validate)({ body: auth_validator_js_1.registerSchema }), controller.register);
exports.authRouter.post("/login", rate_limit_middleware_js_1.loginRateLimiter, (0, validate_middleware_js_1.validate)({ body: auth_validator_js_1.loginSchema }), controller.login);
exports.authRouter.post("/refresh", origin_check_middleware_js_1.requireAllowedOrigin, controller.refresh);
exports.authRouter.post("/logout", origin_check_middleware_js_1.requireAllowedOrigin, controller.logout);
exports.authRouter.get("/me", auth_middleware_js_1.requireAuth, controller.me);
exports.authRouter.post("/send-verification-email", auth_middleware_js_1.requireAuth, rate_limit_middleware_js_1.emailVerificationLimiter, controller.sendVerificationEmail);
exports.authRouter.post("/verify-email", (0, validate_middleware_js_1.validate)({ body: auth_validator_js_1.verifyEmailSchema }), controller.verifyEmail);
exports.authRouter.get("/email-verification-status", auth_middleware_js_1.requireAuth, controller.emailVerificationStatus);
