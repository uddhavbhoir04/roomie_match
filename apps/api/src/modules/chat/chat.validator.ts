import { z } from "zod";

import { paginationQuery } from "../../utils/pagination.js";

export const conversationIdParams = z.object({
  conversationId: z.string().uuid("conversationId must be a valid UUID"),
});

export const listConversationsQuery = z.object({
  ...paginationQuery,
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const listMessagesQuery = z.object({
  cursor: z.coerce.number().int().positive("cursor must be a positive integer").optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(30),
});

export const sendMessageBody = z
  .object({
    message: z
      .string()
      .trim()
      .min(1, "Message cannot be empty")
      .max(2000, "Message must be at most 2000 characters"),
    clientMessageId: z.string().uuid("clientMessageId must be a valid UUID").optional(),
  })
  .strict();

export type ListConversationsQuery = z.infer<typeof listConversationsQuery>;
export type ListMessagesQuery = z.infer<typeof listMessagesQuery>;
export type SendMessageInput = z.infer<typeof sendMessageBody>;
