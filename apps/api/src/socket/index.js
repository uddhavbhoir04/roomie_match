"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initSocketServer = initSocketServer;
const socket_io_1 = require("socket.io");
const zod_1 = require("zod");
const env_js_1 = require("../config/env.js");
const logger_js_1 = require("../config/logger.js");
const rate_limit_middleware_js_1 = require("../middlewares/rate-limit.middleware.js");
const index_js_1 = require("../models/index.js");
const chat_service_js_1 = require("../modules/chat/chat.service.js");
const chat_validator_js_1 = require("../modules/chat/chat.validator.js");
const app_error_js_1 = require("../utils/app-error.js");
const jwt_js_1 = require("../utils/jwt.js");
const realtime_js_1 = require("./realtime.js");
const uuidSchema = zod_1.z.string().uuid();
const joinLeaveSchema = zod_1.z.object({ conversationId: uuidSchema });
const socketSendSchema = chat_validator_js_1.sendMessageBody.extend({ conversationId: uuidSchema });
function replyAck(ack, payload) {
    if (typeof ack === "function") {
        ack(payload);
    }
}
function extractToken(socket) {
    const authToken = socket.handshake.auth?.token;
    if (typeof authToken === "string" && authToken.trim()) {
        return authToken.trim().replace(/^Bearer\s+/i, "");
    }
    const header = socket.handshake.headers.authorization;
    if (typeof header === "string" && header.trim()) {
        const [scheme, token] = header.trim().split(/\s+/);
        if (scheme?.toLowerCase() === "bearer" && token)
            return token;
    }
    return null;
}
function initSocketServer(httpServer) {
    const io = new socket_io_1.Server(httpServer, {
        cors: {
            origin: env_js_1.env.CORS_ORIGINS,
            credentials: true,
            methods: ["GET", "POST"],
        },
    });
    (0, realtime_js_1.setSocketServer)(io);
    // JWT handshake authentication: reject unauthenticated, expired, or suspended users.
    io.use(async (socket, next) => {
        try {
            const token = extractToken(socket);
            if (!token) {
                return next(new Error("AUTH_TOKEN_MISSING"));
            }
            const claims = (0, jwt_js_1.verifyAccessToken)(token);
            const user = await index_js_1.User.findOne({
                where: { publicId: claims.sub },
                attributes: ["id", "publicId", "accountStatus"],
            });
            if (!user)
                return next(new Error("AUTH_TOKEN_INVALID"));
            if (user.accountStatus !== "active")
                return next(new Error("ACCOUNT_SUSPENDED"));
            socket.data.auth = { userId: Number(user.id), publicId: user.publicId };
            return next();
        }
        catch (err) {
            const code = err instanceof app_error_js_1.AppError ? err.code : "AUTH_TOKEN_INVALID";
            return next(new Error(code));
        }
    });
    io.on("connection", (socket) => {
        const auth = socket.data.auth;
        const activeTypingRooms = new Set();
        // Personal room for notification:new and conversation:updated
        void socket.join((0, realtime_js_1.userRoom)(auth.publicId));
        socket.on("conversation:join", async (payload, ack) => {
            const parsed = joinLeaveSchema.safeParse(payload);
            if (!parsed.success) {
                return replyAck(ack, { ok: false, code: "VALIDATION_ERROR", error: "Invalid conversationId" });
            }
            const { conversationId } = parsed.data;
            const allowed = await (0, chat_service_js_1.canAccessConversation)(auth.userId, conversationId);
            if (!allowed) {
                return replyAck(ack, { ok: false, code: "NOT_FOUND", error: "Conversation not found" });
            }
            await socket.join((0, realtime_js_1.conversationRoom)(conversationId));
            return replyAck(ack, { ok: true, data: { conversationId } });
        });
        socket.on("conversation:leave", async (payload, ack) => {
            const parsed = joinLeaveSchema.safeParse(payload);
            if (!parsed.success) {
                return replyAck(ack, { ok: false, code: "VALIDATION_ERROR", error: "Invalid conversationId" });
            }
            const { conversationId } = parsed.data;
            const room = (0, realtime_js_1.conversationRoom)(conversationId);
            if (activeTypingRooms.delete(conversationId)) {
                socket.to(room).emit("typing:stop", { conversationId, userId: auth.publicId });
            }
            await socket.leave(room);
            return replyAck(ack, { ok: true });
        });
        socket.on("message:send", async (payload, ack) => {
            if (!(0, rate_limit_middleware_js_1.allowSocketMessage)(auth.userId)) {
                return replyAck(ack, {
                    ok: false,
                    code: "RATE_LIMITED",
                    error: "You are sending messages too quickly. Please slow down.",
                });
            }
            const parsed = socketSendSchema.safeParse(payload);
            if (!parsed.success) {
                return replyAck(ack, { ok: false, code: "VALIDATION_ERROR", error: "Invalid message payload" });
            }
            const { conversationId, message, clientMessageId } = parsed.data;
            try {
                // Persists to MySQL first, then broadcasts `message:new`, `conversation:updated`, `notification:new`.
                const data = await (0, chat_service_js_1.sendMessage)(auth.userId, conversationId, { message, clientMessageId });
                if (activeTypingRooms.delete(conversationId)) {
                    socket.to((0, realtime_js_1.conversationRoom)(conversationId)).emit("typing:stop", {
                        conversationId,
                        userId: auth.publicId,
                    });
                }
                socket.emit("message:sent", { message: data.message });
                return replyAck(ack, { ok: true, data });
            }
            catch (err) {
                const code = err instanceof app_error_js_1.AppError ? err.code : "INTERNAL_ERROR";
                const msg = err instanceof app_error_js_1.AppError ? err.message : "Failed to send message";
                return replyAck(ack, { ok: false, code, error: msg });
            }
        });
        socket.on("message:read", async (payload, ack) => {
            const parsed = joinLeaveSchema.safeParse(payload);
            if (!parsed.success) {
                return replyAck(ack, { ok: false, code: "VALIDATION_ERROR", error: "Invalid conversationId" });
            }
            try {
                const data = await (0, chat_service_js_1.markConversationRead)(auth.userId, parsed.data.conversationId);
                return replyAck(ack, { ok: true, data });
            }
            catch (err) {
                const code = err instanceof app_error_js_1.AppError ? err.code : "INTERNAL_ERROR";
                const msg = err instanceof app_error_js_1.AppError ? err.message : "Failed to mark conversation as read";
                return replyAck(ack, { ok: false, code, error: msg });
            }
        });
        socket.on("typing:start", async (payload) => {
            const parsed = joinLeaveSchema.safeParse(payload);
            if (!parsed.success)
                return;
            const { conversationId } = parsed.data;
            const room = (0, realtime_js_1.conversationRoom)(conversationId);
            if (!socket.rooms.has(room)) {
                const allowed = await (0, chat_service_js_1.canAccessConversation)(auth.userId, conversationId);
                if (!allowed)
                    return;
            }
            activeTypingRooms.add(conversationId);
            socket.to(room).emit("typing:start", { conversationId, userId: auth.publicId });
        });
        socket.on("typing:stop", (payload) => {
            const parsed = joinLeaveSchema.safeParse(payload);
            if (!parsed.success)
                return;
            const { conversationId } = parsed.data;
            if (activeTypingRooms.delete(conversationId)) {
                socket.to((0, realtime_js_1.conversationRoom)(conversationId)).emit("typing:stop", { conversationId, userId: auth.publicId });
            }
        });
        socket.on("disconnect", (reason) => {
            for (const conversationId of activeTypingRooms) {
                socket.to((0, realtime_js_1.conversationRoom)(conversationId)).emit("typing:stop", {
                    conversationId,
                    userId: auth.publicId,
                });
            }
            activeTypingRooms.clear();
            logger_js_1.logger.debug({ userId: auth.publicId, reason }, "Socket disconnected");
        });
    });
    return io;
}
