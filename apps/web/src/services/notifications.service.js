import { apiRequest } from "@/lib/api/client";
import { markAllNotificationsReadSchema, markNotificationReadSchema, notificationsListSchema, notificationUnreadCountSchema, } from "@/schemas/chat";
export async function getNotifications(opts = {}) {
    const q = new URLSearchParams({
        page: String(opts.page ?? 1),
        limit: String(opts.limit ?? 20),
    });
    if (opts.unreadOnly)
        q.set("unreadOnly", "true");
    const { data } = await apiRequest(`/v1/notifications?${q}`, {
        schema: notificationsListSchema,
        signal: opts.signal,
    });
    return data;
}
export async function getUnreadNotificationCount(signal) {
    const { data } = await apiRequest("/v1/notifications/unread-count", {
        schema: notificationUnreadCountSchema,
        signal,
    });
    return data.unreadCount;
}
export async function markNotificationRead(notificationId) {
    const { data } = await apiRequest(`/v1/notifications/${encodeURIComponent(notificationId)}/read`, {
        method: "PATCH",
        schema: markNotificationReadSchema,
    });
    return data.notification;
}
export async function markAllNotificationsRead() {
    const { data } = await apiRequest("/v1/notifications/read-all", {
        method: "PATCH",
        schema: markAllNotificationsReadSchema,
    });
    return data.updatedCount;
}
