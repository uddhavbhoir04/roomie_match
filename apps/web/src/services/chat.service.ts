import { apiRequest } from "@/lib/api/client";
import {
  conversationDetailSchema,
  conversationListSchema,
  markConversationReadSchema,
  messagesListSchema,
  sendMessageResponseSchema,
  totalUnreadMessagesSchema,
  type ChatMessage,
  type ConversationList,
  type ConversationSummary,
  type MarkConversationReadResult,
  type MessagesList,
} from "@/schemas/chat";

export async function getConversations(page = 1, limit = 20, signal?: AbortSignal): Promise<ConversationList> {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  const { data } = await apiRequest(`/v1/chat/conversations?${q}`, { schema: conversationListSchema, signal });
  return data;
}

export async function getConversation(conversationId: string, signal?: AbortSignal): Promise<ConversationSummary> {
  const { data } = await apiRequest(`/v1/chat/conversations/${encodeURIComponent(conversationId)}`, {
    schema: conversationDetailSchema,
    signal,
  });
  return data.conversation;
}

export async function getMessages(
  conversationId: string,
  opts: { cursor?: string | null; limit?: number; signal?: AbortSignal } = {},
): Promise<MessagesList> {
  const q = new URLSearchParams({ limit: String(opts.limit ?? 30) });
  if (opts.cursor) q.set("cursor", opts.cursor);
  const { data } = await apiRequest(`/v1/chat/conversations/${encodeURIComponent(conversationId)}/messages?${q}`, {
    schema: messagesListSchema,
    signal: opts.signal,
  });
  return data;
}

export async function sendMessageHttp(
  conversationId: string,
  payload: { message: string; clientMessageId?: string },
): Promise<ChatMessage> {
  const { data } = await apiRequest(`/v1/chat/conversations/${encodeURIComponent(conversationId)}/messages`, {
    method: "POST",
    body: payload,
    schema: sendMessageResponseSchema,
  });
  return data.message;
}

export async function markConversationReadHttp(conversationId: string): Promise<MarkConversationReadResult> {
  const { data } = await apiRequest(`/v1/chat/conversations/${encodeURIComponent(conversationId)}/read`, {
    method: "POST",
    schema: markConversationReadSchema,
  });
  return data;
}

export async function hideConversation(conversationId: string): Promise<void> {
  await apiRequest(`/v1/chat/conversations/${encodeURIComponent(conversationId)}`, { method: "DELETE" });
}

export async function getUnreadMessageCount(signal?: AbortSignal): Promise<number> {
  const { data } = await apiRequest("/v1/chat/unread-count", { schema: totalUnreadMessagesSchema, signal });
  return data.totalUnreadCount;
}
