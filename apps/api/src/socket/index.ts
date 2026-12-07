import type { Server as HttpServer } from "node:http";

import { Server, type Socket } from "socket.io";
import { z } from "zod";

import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { allowSocketMessage } from "../middlewares/rate-limit.middleware.js";
import { User } from "../models/index.js";
import { canAccessConversation, markConversationRead, sendMessage } from "../modules/chat/chat.service.js";
import { sendMessageBody } from "../modules/chat/chat.validator.js";
import { AppError } from "../utils/app-error.js";
import { verifyAccessToken } from "../utils/jwt.js";
import { conversationRoom, setSocketServer, userRoom } from "./realtime.js";

const uuidSchema = z.string().uuid();
const joinLeaveSchema = z.object({ conversationId: uuidSchema });
const socketSendSchema = sendMessageBody.extend({ conversationId: uuidSchema });

interface SocketAuthData {
  userId: number;
  publicId: string;
}

type AckCallback = (response: { ok: boolean; error?: string; code?: string; data?: unknown }) => void;

function replyAck(ack: unknown, payload: { ok: boolean; error?: string; code?: string; data?: unknown }) {
  if (typeof ack === "function") {
    (ack as AckCallback)(payload);
  }
}

function extractToken(socket: Socket): string | null {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === "string" && authToken.trim()) {
    return authToken.trim().replace(/^Bearer\s+/i, "");
  }
  const header = socket.handshake.headers.authorization;
  if (typeof header === "string" && header.trim()) {
    const [scheme, token] = header.trim().split(/\s+/);
    if (scheme?.toLowerCase() === "bearer" && token) return token;
  }
  return null;
}

export function initSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CORS_ORIGINS,
      credentials: true,
      methods: ["GET", "POST"],
    },
  });

  setSocketServer(io);

  // JWT handshake authentication: reject unauthenticated, expired, or suspended users.
  io.use(async (socket, next) => {
    try {
      const token = extractToken(socket);
      if (!token) {
        return next(new Error("AUTH_TOKEN_MISSING"));
      }
      const claims = verifyAccessToken(token);
      const user = await User.findOne({
        where: { publicId: claims.sub },
        attributes: ["id", "publicId", "accountStatus"],
      });
      if (!user) return next(new Error("AUTH_TOKEN_INVALID"));
      if (user.accountStatus !== "active") return next(new Error("ACCOUNT_SUSPENDED"));

      socket.data.auth = { userId: Number(user.id), publicId: user.publicId } satisfies SocketAuthData;
      return next();
    } catch (err) {
      const code = err instanceof AppError ? err.code : "AUTH_TOKEN_INVALID";
      return next(new Error(code));
    }
  });

  io.on("connection", (socket) => {
    const auth = socket.data.auth as SocketAuthData;
    const activeTypingRooms = new Set<string>();

    // Personal room for notification:new and conversation:updated
    void socket.join(userRoom(auth.publicId));

    socket.on("conversation:join", async (payload: unknown, ack?: AckCallback) => {
      const parsed = joinLeaveSchema.safeParse(payload);
      if (!parsed.success) {
        return replyAck(ack, { ok: false, code: "VALIDATION_ERROR", error: "Invalid conversationId" });
      }
      const { conversationId } = parsed.data;
      const allowed = await canAccessConversation(auth.userId, conversationId);
      if (!allowed) {
        return replyAck(ack, { ok: false, code: "NOT_FOUND", error: "Conversation not found" });
      }
      await socket.join(conversationRoom(conversationId));
      return replyAck(ack, { ok: true, data: { conversationId } });
    });

    socket.on("conversation:leave", async (payload: unknown, ack?: AckCallback) => {
      const parsed = joinLeaveSchema.safeParse(payload);
      if (!parsed.success) {
        return replyAck(ack, { ok: false, code: "VALIDATION_ERROR", error: "Invalid conversationId" });
      }
      const { conversationId } = parsed.data;
      const room = conversationRoom(conversationId);
      if (activeTypingRooms.delete(conversationId)) {
        socket.to(room).emit("typing:stop", { conversationId, userId: auth.publicId });
      }
      await socket.leave(room);
      return replyAck(ack, { ok: true });
    });

    socket.on("message:send", async (payload: unknown, ack?: AckCallback) => {
      if (!allowSocketMessage(auth.userId)) {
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
        const data = await sendMessage(auth.userId, conversationId, { message, clientMessageId });
        if (activeTypingRooms.delete(conversationId)) {
          socket.to(conversationRoom(conversationId)).emit("typing:stop", {
            conversationId,
            userId: auth.publicId,
          });
        }
        socket.emit("message:sent", { message: data.message });
        return replyAck(ack, { ok: true, data });
      } catch (err) {
        const code = err instanceof AppError ? err.code : "INTERNAL_ERROR";
        const msg = err instanceof AppError ? err.message : "Failed to send message";
        return replyAck(ack, { ok: false, code, error: msg });
      }
    });

    socket.on("message:read", async (payload: unknown, ack?: AckCallback) => {
      const parsed = joinLeaveSchema.safeParse(payload);
      if (!parsed.success) {
        return replyAck(ack, { ok: false, code: "VALIDATION_ERROR", error: "Invalid conversationId" });
      }
      try {
        const data = await markConversationRead(auth.userId, parsed.data.conversationId);
        return replyAck(ack, { ok: true, data });
      } catch (err) {
        const code = err instanceof AppError ? err.code : "INTERNAL_ERROR";
        const msg = err instanceof AppError ? err.message : "Failed to mark conversation as read";
        return replyAck(ack, { ok: false, code, error: msg });
      }
    });

    socket.on("typing:start", async (payload: unknown) => {
      const parsed = joinLeaveSchema.safeParse(payload);
      if (!parsed.success) return;
      const { conversationId } = parsed.data;
      const room = conversationRoom(conversationId);
      if (!socket.rooms.has(room)) {
        const allowed = await canAccessConversation(auth.userId, conversationId);
        if (!allowed) return;
      }
      activeTypingRooms.add(conversationId);
      socket.to(room).emit("typing:start", { conversationId, userId: auth.publicId });
    });

    socket.on("typing:stop", (payload: unknown) => {
      const parsed = joinLeaveSchema.safeParse(payload);
      if (!parsed.success) return;
      const { conversationId } = parsed.data;
      if (activeTypingRooms.delete(conversationId)) {
        socket.to(conversationRoom(conversationId)).emit("typing:stop", { conversationId, userId: auth.publicId });
      }
    });

    socket.on("disconnect", (reason) => {
      for (const conversationId of activeTypingRooms) {
        socket.to(conversationRoom(conversationId)).emit("typing:stop", {
          conversationId,
          userId: auth.publicId,
        });
      }
      activeTypingRooms.clear();
      logger.debug({ userId: auth.publicId, reason }, "Socket disconnected");
    });
  });

  return io;
}
