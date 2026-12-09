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
exports.chatRouter = void 0;
const express_1 = require("express");
const auth_middleware_js_1 = require("../../middlewares/auth.middleware.js");
const rate_limit_middleware_js_1 = require("../../middlewares/rate-limit.middleware.js");
const validate_middleware_js_1 = require("../../middlewares/validate.middleware.js");
const controller = __importStar(require("./chat.controller.js"));
const chat_validator_js_1 = require("./chat.validator.js");
exports.chatRouter = (0, express_1.Router)();
exports.chatRouter.use(auth_middleware_js_1.requireAuth);
exports.chatRouter.get("/unread-count", controller.getUnreadCount);
exports.chatRouter.get("/conversations", (0, validate_middleware_js_1.validate)({ query: chat_validator_js_1.listConversationsQuery }), controller.listConversations);
exports.chatRouter.get("/conversations/:conversationId", (0, validate_middleware_js_1.validate)({ params: chat_validator_js_1.conversationIdParams }), controller.getConversation);
exports.chatRouter.get("/conversations/:conversationId/messages", (0, validate_middleware_js_1.validate)({ params: chat_validator_js_1.conversationIdParams, query: chat_validator_js_1.listMessagesQuery }), controller.listMessages);
exports.chatRouter.post("/conversations/:conversationId/messages", rate_limit_middleware_js_1.chatMessageLimiter, (0, validate_middleware_js_1.validate)({ params: chat_validator_js_1.conversationIdParams, body: chat_validator_js_1.sendMessageBody }), controller.sendMessage);
exports.chatRouter.post("/conversations/:conversationId/read", (0, validate_middleware_js_1.validate)({ params: chat_validator_js_1.conversationIdParams }), controller.markConversationRead);
exports.chatRouter.delete("/conversations/:conversationId", (0, validate_middleware_js_1.validate)({ params: chat_validator_js_1.conversationIdParams }), controller.hideConversation);
