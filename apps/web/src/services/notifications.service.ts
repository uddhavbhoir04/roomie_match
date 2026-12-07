import { apiRequest } from "@/lib/api/client";
import {
  markAllNotificationsReadSchema,
  markNotificationReadSchema,
  notificationsListSchema,
  notificationUnreadCountSchema,
  type AppNotification,
  type NotificationsList,
} from "@/schemas/chat";

export async function getNotifications(
  opts: { page?: number; limit?: number; unreadOnly?: boolean; signal?: AbortSignal } = {},
): Promise<NotificationsList> {
  const q = new URLSearchParams({
    page: String(opts.page ?? 1),
    limit: String(opts.limit ?? 20),
  });
  if (opts.unreadOnly) q.set("unreadOnly", "true");
  const { data } = await apiRequest(`/v1/notifications?${q}`, {
    schema: notificationsListSchema,
    signal: opts.signal,
  });
  return data;
}

export async function getUnreadNotificationCount(signal?: AbortSignal): Promise<number> {
  const { data } = await apiRequest("/v1/notifications/unread-count", {
    schema: notificationUnreadCountSchema,
    signal,
  });
  return data.unreadCount;
}

export async function markNotificationRead(notificationId: string): Promise<AppNotification> {
  const { data } = await apiRequest(`/v1/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: "PATCH",
    schema: markNotificationReadSchema,
  });
  return data.notification;
}

export async function markAllNotificationsRead(): Promise<number> {
  const { data } = await apiRequest("/v1/notifications/read-all", {
    method: "PATCH",
    schema: markAllNotificationsReadSchema,
  });
  return data.updatedCount;
}
