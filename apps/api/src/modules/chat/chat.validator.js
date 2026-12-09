"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendMessageBody = exports.listMessagesQuery = exports.listConversationsQuery = exports.conversationIdParams = void 0;
const zod_1 = require("zod");
const pagination_js_1 = require("../../utils/pagination.js");
exports.conversationIdParams = zod_1.z.object({
    conversationId: zod_1.z.string().uuid("conversationId must be a valid UUID"),
});
exports.listConversationsQuery = zod_1.z.object({
    ...pagination_js_1.paginationQuery,
    limit: zod_1.z.coerce.number().int().min(1).max(50).default(20),
});
exports.listMessagesQuery = zod_1.z.object({
    cursor: zod_1.z.coerce.number().int().positive("cursor must be a positive integer").optional(),
    page: zod_1.z.coerce.number().int().min(1).max(10_000).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(50).default(30),
});
exports.sendMessageBody = zod_1.z
    .object({
    message: zod_1.z
        .string()
        .trim()
        .min(1, "Message cannot be empty")
        .max(2000, "Message must be at most 2000 characters"),
    clientMessageId: zod_1.z.string().uuid("clientMessageId must be a valid UUID").optional(),
})
    .strict();
