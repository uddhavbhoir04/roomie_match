"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.conversationRoom = exports.userRoom = void 0;
exports.setSocketServer = setSocketServer;
exports.getSocketServer = getSocketServer;
exports.emitToUser = emitToUser;
exports.emitToConversation = emitToConversation;
let ioInstance = null;
function setSocketServer(io) {
    ioInstance = io;
}
function getSocketServer() {
    return ioInstance;
}
const userRoom = (publicId) => `user:${publicId}`;
exports.userRoom = userRoom;
const conversationRoom = (conversationId) => `conversation:${conversationId}`;
exports.conversationRoom = conversationRoom;
function emitToUser(publicId, event, payload) {
    ioInstance?.to((0, exports.userRoom)(publicId)).emit(event, payload);
}
function emitToConversation(conversationId, event, payload) {
    ioInstance?.to((0, exports.conversationRoom)(conversationId)).emit(event, payload);
}
