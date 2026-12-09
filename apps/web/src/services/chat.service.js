import { apiRequest } from "@/lib/api/client";
import { conversationDetailSchema, conversationListSchema, markConversationReadSchema, messagesListSchema, sendMessageResponseSchema, totalUnreadMessagesSchema, } from "@/schemas/chat";
export async function getConversations(page = 1, limit = 20, signal) {
    const q = new URLSearchParams({ page: String(page), limit: String(limit) });
    const { data } = await apiRequest(`/v1/chat/conversations?${q}`, { schema: conversationListSchema, signal });
    return data;
}
export async function getConversation(conversationId, signal) {
    const { data } = await apiRequest(`/v1/chat/conversations/${encodeURIComponent(conversationId)}`, {
        schema: conversationDetailSchema,
        signal,
    });
    return data.conversation;
}
export async function getMessages(conversationId, opts = {}) {
    const q = new URLSearchParams({ limit: String(opts.limit ?? 30) });
    if (opts.cursor)
        q.set("cursor", opts.cursor);
    const { data } = await apiRequest(`/v1/chat/conversations/${encodeURIComponent(conversationId)}/messages?${q}`, {
        schema: messagesListSchema,
        signal: opts.signal,
    });
    return data;
}
export async function sendMessageHttp(conversationId, payload) {
    const { data } = await apiRequest(`/v1/chat/conversations/${encodeURIComponent(conversationId)}/messages`, {
        method: "POST",
        body: payload,
        schema: sendMessageResponseSchema,
    });
    return data.message;
}
export async function markConversationReadHttp(conversationId) {
    const { data } = await apiRequest(`/v1/chat/conversations/${encodeURIComponent(conversationId)}/read`, {
        method: "POST",
        schema: markConversationReadSchema,
    });
    return data;
}
export async function hideConversation(conversationId) {
    await apiRequest(`/v1/chat/conversations/${encodeURIComponent(conversationId)}`, { method: "DELETE" });
}
export async function getUnreadMessageCount(signal) {
    const { data } = await apiRequest("/v1/chat/unread-count", { schema: totalUnreadMessagesSchema, signal });
    return data.totalUnreadCount;
}
