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
exports.markAllNotificationsRead = exports.markNotificationRead = exports.getUnreadCount = exports.listNotifications = void 0;
const api_response_js_1 = require("../../utils/api-response.js");
const service = __importStar(require("./notifications.service.js"));
const listNotifications = async (req, res) => {
    const data = await service.listNotifications(req.auth.userId, req.validatedQuery);
    (0, api_response_js_1.sendSuccess)(res, { message: "Notifications fetched successfully", data });
};
exports.listNotifications = listNotifications;
const getUnreadCount = async (req, res) => {
    const data = await service.getUnreadCount(req.auth.userId);
    (0, api_response_js_1.sendSuccess)(res, { message: "Unread notification count fetched successfully", data });
};
exports.getUnreadCount = getUnreadCount;
const markNotificationRead = async (req, res) => {
    const { notificationId } = req.params;
    const data = await service.markNotificationRead(req.auth.userId, notificationId);
    (0, api_response_js_1.sendSuccess)(res, { message: "Notification marked as read", data });
};
exports.markNotificationRead = markNotificationRead;
const markAllNotificationsRead = async (req, res) => {
    const data = await service.markAllNotificationsRead(req.auth.userId);
    (0, api_response_js_1.sendSuccess)(res, { message: "All notifications marked as read", data });
};
exports.markAllNotificationsRead = markAllNotificationsRead;
