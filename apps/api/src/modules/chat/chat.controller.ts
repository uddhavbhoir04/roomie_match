import type { RequestHandler } from "express";

import { sendSuccess } from "../../utils/api-response.js";
import * as service from "./chat.service.js";
import type { ListConversationsQuery, ListMessagesQuery, SendMessageInput } from "./chat.validator.js";

export const listConversations: RequestHandler = async (req, res) => {
  const data = await service.listConversations(req.auth!.userId, req.validatedQuery as ListConversationsQuery);
  sendSuccess(res, { message: "Conversations fetched successfully", data });
};

export const getUnreadCount: RequestHandler = async (req, res) => {
  const data = await service.getTotalUnreadCount(req.auth!.userId);
  sendSuccess(res, { message: "Unread message count fetched successfully", data });
};

export const getConversation: RequestHandler = async (req, res) => {
  const data = await service.getConversation(req.auth!.userId, String(req.params.conversationId));
  sendSuccess(res, { message: "Conversation fetched successfully", data });
};

export const listMessages: RequestHandler = async (req, res) => {
  const data = await service.listMessages(
    req.auth!.userId,
    String(req.params.conversationId),
    req.validatedQuery as ListMessagesQuery,
  );
  sendSuccess(res, { message: "Messages fetched successfully", data });
};

export const sendMessage: RequestHandler = async (req, res) => {
  const data = await service.sendMessage(
    req.auth!.userId,
    String(req.params.conversationId),
    req.body as SendMessageInput,
  );
  sendSuccess(res, { status: 201, message: "Message sent successfully", data });
};

export const markConversationRead: RequestHandler = async (req, res) => {
  const data = await service.markConversationRead(req.auth!.userId, String(req.params.conversationId));
  sendSuccess(res, { message: "Conversation marked as read", data });
};

export const hideConversation: RequestHandler = async (req, res) => {
  await service.hideConversation(req.auth!.userId, String(req.params.conversationId));
  sendSuccess(res, { message: "Conversation removed from inbox" });
};
