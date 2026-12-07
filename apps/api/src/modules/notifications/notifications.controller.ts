import type { RequestHandler } from "express";

import { sendSuccess } from "../../utils/api-response.js";
import * as service from "./notifications.service.js";
import type { ListNotificationsQuery } from "./notifications.validator.js";

export const listNotifications: RequestHandler = async (req, res) => {
  const data = await service.listNotifications(req.auth!.userId, req.validatedQuery as ListNotificationsQuery);
  sendSuccess(res, { message: "Notifications fetched successfully", data });
};

export const getUnreadCount: RequestHandler = async (req, res) => {
  const data = await service.getUnreadCount(req.auth!.userId);
  sendSuccess(res, { message: "Unread notification count fetched successfully", data });
};

export const markNotificationRead: RequestHandler = async (req, res) => {
  const { notificationId } = req.params as { notificationId: string };
  const data = await service.markNotificationRead(req.auth!.userId, notificationId);
  sendSuccess(res, { message: "Notification marked as read", data });
};

export const markAllNotificationsRead: RequestHandler = async (req, res) => {
  const data = await service.markAllNotificationsRead(req.auth!.userId);
  sendSuccess(res, { message: "All notifications marked as read", data });
};
