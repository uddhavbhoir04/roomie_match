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
exports.usersRouter = void 0;
const express_1 = require("express");
const auth_middleware_js_1 = require("../../middlewares/auth.middleware.js");
const rate_limit_middleware_js_1 = require("../../middlewares/rate-limit.middleware.js");
const validate_middleware_js_1 = require("../../middlewares/validate.middleware.js");
const blocksController = __importStar(require("../blocks/blocks.controller.js"));
const matching_validators_js_1 = require("../matching/matching.validators.js");
const reportsController = __importStar(require("../reports/reports.controller.js"));
const reports_validator_js_1 = require("../reports/reports.validator.js");
/**
 * User safety routes under /api/v1/users:
 * - GET    /blocked
 * - POST   /:userId/block
 * - DELETE /:userId/block
 * - POST   /:userId/report
 */
exports.usersRouter = (0, express_1.Router)();
exports.usersRouter.use(auth_middleware_js_1.requireAuth);
exports.usersRouter.get("/blocked", blocksController.listBlocks);
exports.usersRouter.post("/:userId/block", rate_limit_middleware_js_1.discoveryActionLimiter, (0, validate_middleware_js_1.validate)({ params: matching_validators_js_1.userIdParams }), blocksController.blockUser);
exports.usersRouter.delete("/:userId/block", (0, validate_middleware_js_1.validate)({ params: matching_validators_js_1.userIdParams }), blocksController.unblockUser);
exports.usersRouter.post("/:userId/report", rate_limit_middleware_js_1.discoveryActionLimiter, (0, validate_middleware_js_1.validate)({ params: matching_validators_js_1.userIdParams, body: reports_validator_js_1.reportUserBody }), reportsController.reportUser);
