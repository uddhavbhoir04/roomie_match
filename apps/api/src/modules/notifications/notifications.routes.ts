import { Router } from "express";

import { requireAuth } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./notifications.controller.js";
import { listNotificationsQuery, notificationIdParams } from "./notifications.validator.js";

export const notificationsRouter = Router();

notificationsRouter.use(requireAuth);

notificationsRouter.get("/", validate({ query: listNotificationsQuery }), controller.listNotifications);
notificationsRouter.get("/unread-count", controller.getUnreadCount);
notificationsRouter.patch("/read-all", controller.markAllNotificationsRead);
notificationsRouter.patch("/:notificationId/read", validate({ params: notificationIdParams }), controller.markNotificationRead);
