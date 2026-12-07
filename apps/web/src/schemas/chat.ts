import { z } from "zod";

import { MATCH_STATUSES, paginationSchema, profileCardSchema } from "./matching";

export const MESSAGE_TYPES = ["TEXT", "SYSTEM"] as const;

export const chatMessageSchema = z.object({
  messageId: z.string(),
  conversationId: z.string(),
  senderId: z.string(),
  messageType: z.enum(MESSAGE_TYPES),
  messageContent: z.string(),
  clientMessageId: z.string().nullable(),
  isRead: z.boolean(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});

export const conversationSummarySchema = z.object({
  conversationId: z.string(),
  matchId: z.string(),
  matchStatus: z.enum(MATCH_STATUSES),
  otherParticipant: profileCardSchema,
  lastMessage: chatMessageSchema.nullable(),
  lastMessageAt: z.string().nullable(),
  unreadCount: z.number(),
  muted: z.boolean(),
  createdAt: z.string().optional(),
});

export const conversationListSchema = z.object({
  conversations: z.array(conversationSummarySchema),
  totalUnreadCount: z.number(),
  pagination: paginationSchema,
});

export const conversationDetailSchema = z.object({
  conversation: conversationSummarySchema,
});

export const messagesListSchema = z.object({
  messages: z.array(chatMessageSchema),
  meta: z.object({
    nextCursor: z.string().nullable(),
    hasMore: z.boolean(),
  }),
  pagination: paginationSchema,
});

export const sendMessageResponseSchema = z.object({
  message: chatMessageSchema,
});

export const markConversationReadSchema = z.object({
  conversationId: z.string(),
  readerId: z.string(),
  lastReadMessageId: z.string().nullable(),
  readAt: z.string(),
  markedCount: z.number(),
});

export const totalUnreadMessagesSchema = z.object({
  totalUnreadCount: z.number(),
});

export const NOTIFICATION_TYPES = ["NEW_MATCH", "NEW_MESSAGE", "CHAT_ACTIVITY"] as const;

export const notificationSchema = z.object({
  notificationId: z.string(),
  type: z.enum(NOTIFICATION_TYPES),
  title: z.string(),
  body: z.string(),
  referenceId: z.string().nullable(),
  isRead: z.boolean(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});

export const notificationsListSchema = z.object({
  notifications: z.array(notificationSchema),
  unreadCount: z.number(),
  pagination: paginationSchema,
});

export const notificationUnreadCountSchema = z.object({
  unreadCount: z.number(),
});

export const markNotificationReadSchema = z.object({
  notification: notificationSchema,
});

export const markAllNotificationsReadSchema = z.object({
  updatedCount: z.number(),
});

export const REPORT_REASONS = [
  "INAPPROPRIATE_BEHAVIOUR",
  "HARASSMENT",
  "SPAM",
  "FAKE_PROFILE",
  "SCAM",
  "OTHER",
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

export const blockedUserSchema = z.object({
  userId: z.string(),
  displayName: z.string(),
  blockedAt: z.string(),
});

export const blockedUsersListSchema = z.object({
  blocks: z.array(blockedUserSchema),
});

export const reportResponseSchema = z.object({
  report: z.object({
    reportId: z.string(),
    reason: z.enum(REPORT_REASONS),
    status: z.string(),
    createdAt: z.string(),
  }),
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;
export type ConversationSummary = z.infer<typeof conversationSummarySchema>;
export type ConversationList = z.infer<typeof conversationListSchema>;
export type MessagesList = z.infer<typeof messagesListSchema>;
export type MarkConversationReadResult = z.infer<typeof markConversationReadSchema>;
export type AppNotification = z.infer<typeof notificationSchema>;
export type NotificationsList = z.infer<typeof notificationsListSchema>;
export type BlockedUser = z.infer<typeof blockedUserSchema>;
