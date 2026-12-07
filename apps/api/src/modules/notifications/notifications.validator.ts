import { z } from "zod";

import { paginationQuery } from "../../utils/pagination.js";

export const notificationIdParams = z.object({
  notificationId: z.string().uuid("notificationId must be a valid UUID"),
});

export const listNotificationsQuery = z.object({
  ...paginationQuery,
  limit: z.coerce.number().int().min(1).max(50).default(20),
  unreadOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

export type ListNotificationsQuery = z.infer<typeof listNotificationsQuery>;
