import { Router } from "express";

import { requireAuth } from "../../middlewares/auth.middleware.js";
import { chatMessageLimiter } from "../../middlewares/rate-limit.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./chat.controller.js";
import {
  conversationIdParams,
  listConversationsQuery,
  listMessagesQuery,
  sendMessageBody,
} from "./chat.validator.js";

export const chatRouter = Router();

chatRouter.use(requireAuth);

chatRouter.get("/unread-count", controller.getUnreadCount);
chatRouter.get("/conversations", validate({ query: listConversationsQuery }), controller.listConversations);
chatRouter.get("/conversations/:conversationId", validate({ params: conversationIdParams }), controller.getConversation);
chatRouter.get(
  "/conversations/:conversationId/messages",
  validate({ params: conversationIdParams, query: listMessagesQuery }),
  controller.listMessages,
);
chatRouter.post(
  "/conversations/:conversationId/messages",
  chatMessageLimiter,
  validate({ params: conversationIdParams, body: sendMessageBody }),
  controller.sendMessage,
);
chatRouter.post(
  "/conversations/:conversationId/read",
  validate({ params: conversationIdParams }),
  controller.markConversationRead,
);
chatRouter.delete(
  "/conversations/:conversationId",
  validate({ params: conversationIdParams }),
  controller.hideConversation,
);
