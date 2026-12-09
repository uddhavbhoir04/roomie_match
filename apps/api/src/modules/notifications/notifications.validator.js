"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listNotificationsQuery = exports.notificationIdParams = void 0;
const zod_1 = require("zod");
const pagination_js_1 = require("../../utils/pagination.js");
exports.notificationIdParams = zod_1.z.object({
    notificationId: zod_1.z.string().uuid("notificationId must be a valid UUID"),
});
exports.listNotificationsQuery = zod_1.z.object({
    ...pagination_js_1.paginationQuery,
    limit: zod_1.z.coerce.number().int().min(1).max(50).default(20),
    unreadOnly: zod_1.z
        .enum(["true", "false"])
        .optional()
        .transform((v) => v === "true"),
});
