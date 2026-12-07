import { Op, type Transaction } from "sequelize";

import { User, UserNotification, type NotificationType } from "../../models/index.js";
import { emitToUser } from "../../socket/realtime.js";
import { AppError } from "../../utils/app-error.js";
import { buildPagination, offsetOf } from "../../utils/pagination.js";
import type { ListNotificationsQuery } from "./notifications.validator.js";

export interface NotificationDto {
  notificationId: string;
  type: NotificationType;
  title: string;
  body: string;
  referenceId: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export function serializeNotification(n: UserNotification): NotificationDto {
  return {
    notificationId: n.publicId,
    type: n.type,
    title: n.title,
    body: n.body,
    referenceId: n.referenceId,
    isRead: Boolean(n.isRead),
    readAt: n.readAt ? n.readAt.toISOString() : null,
    createdAt: n.createdAt.toISOString(),
  };
}

/**
 * Creates a private in-app notification for `userId` and emits `notification:new`
 * to that user's personal Socket.IO room if connected.
 */
export async function createNotification(
  input: {
    userId: number;
    recipientPublicId?: string;
    type: NotificationType;
    title: string;
    body: string;
    referenceId?: string | null;
  },
  transaction?: Transaction,
): Promise<NotificationDto> {
  const row = await UserNotification.create(
    {
      userId: input.userId,
      type: input.type,
      title: input.title.slice(0, 150),
      body: input.body.slice(0, 500),
      referenceId: input.referenceId ?? null,
    },
    { transaction },
  );
  await row.reload({ transaction });
  const dto = serializeNotification(row);

  let publicId = input.recipientPublicId;
  if (!publicId && !transaction) {
    const user = await User.findByPk(input.userId, { attributes: ["publicId"] });
    publicId = user?.publicId;
  }
  if (publicId && !transaction) {
    emitToUser(publicId, "notification:new", { notification: dto });
  }
  return dto;
}

export async function listNotifications(userId: number, q: ListNotificationsQuery) {
  const where = {
    userId,
    ...(q.unreadOnly ? { isRead: false } : {}),
  };
  const { rows, count } = await UserNotification.findAndCountAll({
    where,
    order: [["id", "DESC"]],
    limit: q.limit,
    offset: offsetOf(q.page, q.limit),
  });
  const unreadCount = await UserNotification.count({ where: { userId, isRead: false } });
  return {
    notifications: rows.map(serializeNotification),
    unreadCount,
    pagination: buildPagination(q.page, q.limit, count),
  };
}

export async function getUnreadCount(userId: number) {
  const unreadCount = await UserNotification.count({ where: { userId, isRead: false } });
  return { unreadCount };
}

export async function markNotificationRead(userId: number, notificationId: string) {
  const notification = await UserNotification.findOne({
    where: { publicId: notificationId, userId },
  });
  if (!notification) {
    throw AppError.notFound("Notification not found");
  }
  if (!notification.isRead) {
    await notification.update({ isRead: true, readAt: new Date() });
    await notification.reload();
  }
  return { notification: serializeNotification(notification) };
}

export async function markAllNotificationsRead(userId: number) {
  const now = new Date();
  const [updatedCount] = await UserNotification.update(
    { isRead: true, readAt: now },
    { where: { userId, isRead: false, id: { [Op.gt]: 0 } } },
  );
  return { updatedCount };
}
