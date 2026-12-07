import { io, type Socket } from "socket.io-client";

import type { ChatMessage } from "@/schemas/chat";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api").replace(/\/$/, "");
const SOCKET_ORIGIN = (process.env.NEXT_PUBLIC_SOCKET_URL ?? API_BASE.replace(/\/api$/, "")).replace(/\/$/, "");

export interface SocketAck<T = unknown> {
  ok: boolean;
  error?: string;
  code?: string;
  data?: T;
}

let socket: Socket | null = null;
let currentToken: string | null = null;

export function getChatSocket(): Socket | null {
  return socket;
}

/**
 * Connects (or updates auth token on) the singleton Socket.IO client.
 * Only connects when an access token is present.
 */
export function connectChatSocket(accessToken: string): Socket {
  if (process.env.NODE_ENV === "test") {
    // Avoid opening real WebSocket connections in jsdom unit tests.
    return {
      connected: false,
      on: () => {},
      off: () => {},
      emit: () => {},
      connect: () => {},
      disconnect: () => {},
      removeAllListeners: () => {},
    } as unknown as Socket;
  }
  if (socket && currentToken === accessToken) {
    if (!socket.connected) socket.connect();
    return socket;
  }

  if (socket) {
    socket.disconnect();
    socket = null;
  }

  currentToken = accessToken;
  socket = io(SOCKET_ORIGIN, {
    auth: { token: accessToken },
    withCredentials: true,
    transports: ["websocket", "polling"],
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10_000,
  });

  return socket;
}

export function disconnectChatSocket(): void {
  currentToken = null;
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}

export function emitJoinConversation(conversationId: string): Promise<SocketAck<{ conversationId: string }>> {
  return new Promise((resolve) => {
    if (!socket || !socket.connected) {
      resolve({ ok: false, code: "DISCONNECTED", error: "Socket disconnected" });
      return;
    }
    socket.emit("conversation:join", { conversationId }, (ack: SocketAck<{ conversationId: string }>) => {
      resolve(ack ?? { ok: true });
    });
  });
}

export function emitLeaveConversation(conversationId: string): void {
  if (socket?.connected) {
    socket.emit("conversation:leave", { conversationId });
  }
}

export function emitSendMessage(payload: {
  conversationId: string;
  message: string;
  clientMessageId?: string;
}): Promise<SocketAck<{ message: ChatMessage }>> {
  return new Promise((resolve) => {
    if (!socket || !socket.connected) {
      resolve({ ok: false, code: "DISCONNECTED", error: "Socket disconnected" });
      return;
    }
    socket.emit("message:send", payload, (ack: SocketAck<{ message: ChatMessage }>) => {
      resolve(ack ?? { ok: false, error: "No acknowledgement from server" });
    });
  });
}

export function emitMarkRead(conversationId: string): void {
  if (socket?.connected) {
    socket.emit("message:read", { conversationId });
  }
}

export function emitTypingStart(conversationId: string): void {
  if (socket?.connected) {
    socket.emit("typing:start", { conversationId });
  }
}

export function emitTypingStop(conversationId: string): void {
  if (socket?.connected) {
    socket.emit("typing:stop", { conversationId });
  }
}
