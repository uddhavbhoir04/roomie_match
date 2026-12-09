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
exports.lifestyleRouter = void 0;
const express_1 = require("express");
const auth_middleware_js_1 = require("../../middlewares/auth.middleware.js");
const validate_middleware_js_1 = require("../../middlewares/validate.middleware.js");
const controller = __importStar(require("./lifestyle.controller.js"));
const lifestyle_validator_js_1 = require("./lifestyle.validator.js");
exports.lifestyleRouter = (0, express_1.Router)();
exports.lifestyleRouter.use(auth_middleware_js_1.requireAuth);
exports.lifestyleRouter.post("/", (0, validate_middleware_js_1.validate)({ body: lifestyle_validator_js_1.createLifestyleSchema }), controller.createOrReplaceLifestyle);
exports.lifestyleRouter.get("/me", controller.getMyLifestyle);
exports.lifestyleRouter.put("/me", (0, validate_middleware_js_1.validate)({ body: lifestyle_validator_js_1.updateLifestyleSchema }), controller.updateMyLifestyle);
exports.lifestyleRouter.post("/preferences", (0, validate_middleware_js_1.validate)({ body: lifestyle_validator_js_1.savePreferencesSchema }), controller.savePreferences);
exports.lifestyleRouter.get("/preferences", controller.getPreferences);
