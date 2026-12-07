import type { Server } from "socket.io";

let ioInstance: Server | null = null;

export function setSocketServer(io: Server | null) {
  ioInstance = io;
}

export function getSocketServer(): Server | null {
  return ioInstance;
}

export const userRoom = (publicId: string) => `user:${publicId}`;
export const conversationRoom = (conversationId: string) => `conversation:${conversationId}`;

export function emitToUser(publicId: string, event: string, payload: unknown) {
  ioInstance?.to(userRoom(publicId)).emit(event, payload);
}

export function emitToConversation(conversationId: string, event: string, payload: unknown) {
  ioInstance?.to(conversationRoom(conversationId)).emit(event, payload);
}
