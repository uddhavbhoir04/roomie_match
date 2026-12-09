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
exports.discoveryRouter = void 0;
const express_1 = require("express");
const auth_middleware_js_1 = require("../../middlewares/auth.middleware.js");
const rate_limit_middleware_js_1 = require("../../middlewares/rate-limit.middleware.js");
const validate_middleware_js_1 = require("../../middlewares/validate.middleware.js");
const matching_validators_js_1 = require("../matching/matching.validators.js");
const controller = __importStar(require("./discovery.controller.js"));
const discovery_validator_js_1 = require("./discovery.validator.js");
exports.discoveryRouter = (0, express_1.Router)();
exports.discoveryRouter.use(auth_middleware_js_1.requireAuth);
exports.discoveryRouter.get("/", (0, validate_middleware_js_1.validate)({ query: discovery_validator_js_1.discoveryQuerySchema }), controller.getDiscovery);
exports.discoveryRouter.get("/stats", controller.getStats);
exports.discoveryRouter.get("/profiles/:userId", (0, validate_middleware_js_1.validate)({ params: matching_validators_js_1.userIdParams }), controller.getDiscoveryProfile);
exports.discoveryRouter.post("/action", rate_limit_middleware_js_1.discoveryActionLimiter, (0, validate_middleware_js_1.validate)({ body: discovery_validator_js_1.discoveryActionSchema }), controller.postAction);
