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
exports.hideConversation = exports.markConversationRead = exports.sendMessage = exports.listMessages = exports.getConversation = exports.getUnreadCount = exports.listConversations = void 0;
const api_response_js_1 = require("../../utils/api-response.js");
const service = __importStar(require("./chat.service.js"));
const listConversations = async (req, res) => {
    const data = await service.listConversations(req.auth.userId, req.validatedQuery);
    (0, api_response_js_1.sendSuccess)(res, { message: "Conversations fetched successfully", data });
};
exports.listConversations = listConversations;
const getUnreadCount = async (req, res) => {
    const data = await service.getTotalUnreadCount(req.auth.userId);
    (0, api_response_js_1.sendSuccess)(res, { message: "Unread message count fetched successfully", data });
};
exports.getUnreadCount = getUnreadCount;
const getConversation = async (req, res) => {
    const data = await service.getConversation(req.auth.userId, String(req.params.conversationId));
    (0, api_response_js_1.sendSuccess)(res, { message: "Conversation fetched successfully", data });
};
exports.getConversation = getConversation;
const listMessages = async (req, res) => {
    const data = await service.listMessages(req.auth.userId, String(req.params.conversationId), req.validatedQuery);
    (0, api_response_js_1.sendSuccess)(res, { message: "Messages fetched successfully", data });
};
exports.listMessages = listMessages;
const sendMessage = async (req, res) => {
    const data = await service.sendMessage(req.auth.userId, String(req.params.conversationId), req.body);
    (0, api_response_js_1.sendSuccess)(res, { status: 201, message: "Message sent successfully", data });
};
exports.sendMessage = sendMessage;
const markConversationRead = async (req, res) => {
    const data = await service.markConversationRead(req.auth.userId, String(req.params.conversationId));
    (0, api_response_js_1.sendSuccess)(res, { message: "Conversation marked as read", data });
};
exports.markConversationRead = markConversationRead;
const hideConversation = async (req, res) => {
    await service.hideConversation(req.auth.userId, String(req.params.conversationId));
    (0, api_response_js_1.sendSuccess)(res, { message: "Conversation removed from inbox" });
};
exports.hideConversation = hideConversation;
