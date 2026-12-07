"use client";

import Link from "next/link";
import { Bell, CheckCheck, HeartHandshake, MessageCircle, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { EmptyState, LinkButton, ListSkeleton, PageHeading } from "@/components/matching/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useResource } from "@/hooks/use-resource";
import { errorMessage } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/roommate-display";
import { chatRoute, matchRoute, ROUTES } from "@/lib/routes";
import { getChatSocket } from "@/lib/socket/chat-socket";
import type { AppNotification } from "@/schemas/chat";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/notifications.service";
import { useChatStore } from "@/store/chat-store";

function notificationHref(n: AppNotification): string | null {
  if (!n.referenceId) return null;
  if (n.type === "NEW_MATCH") return matchRoute(n.referenceId);
  if (n.type === "NEW_MESSAGE" || n.type === "CHAT_ACTIVITY") return chatRoute(n.referenceId);
  return null;
}

export function NotificationsScreen() {
  const resource = useResource("notifications", (signal) => getNotifications({ page: 1, limit: 30, signal }));
  const [markingAll, setMarkingAll] = useState(false);

  const initialUnread = resource.status === "ready" ? resource.data.unreadCount : null;
  useEffect(() => {
    if (initialUnread !== null) {
      useChatStore.getState().setUnreadNotificationsCount(initialUnread);
    }
  }, [initialUnread]);

  useEffect(() => {
    const socket = getChatSocket();
    if (!socket) return;

    const onNew = (payload: { notification?: AppNotification }) => {
      if (!payload?.notification) return;
      const incoming = payload.notification;
      resource.setData((prev) => {
        if (prev.notifications.some((n) => n.notificationId === incoming.notificationId)) return prev;
        const unreadCount = prev.unreadCount + (incoming.isRead ? 0 : 1);
        return {
          ...prev,
          unreadCount,
          notifications: [incoming, ...prev.notifications],
        };
      });
    };

    socket.on("notification:new", onNew);
    return () => {
      socket.off("notification:new", onNew);
    };
  }, [resource]);

  async function handleMarkRead(notificationId: string) {
    try {
      const updated = await markNotificationRead(notificationId);
      resource.setData((prev) => {
        const notifications = prev.notifications.map((n) => (n.notificationId === notificationId ? updated : n));
        const unreadCount = notifications.filter((n) => !n.isRead).length;
        return { ...prev, notifications, unreadCount };
      });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function handleMarkAllRead() {
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      resource.setData((prev) => {
        const now = new Date().toISOString();
        const notifications = prev.notifications.map((n) => (n.isRead ? n : { ...n, isRead: true, readAt: now }));
        return { ...prev, notifications, unreadCount: 0 };
      });
      toast.success("All notifications marked as read");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setMarkingAll(false);
    }
  }

  if (resource.status === "loading") {
    return (
      <div>
        <PageHeading title="Notifications" description="Updates on your matches and messages." />
        <ListSkeleton label="Loading notifications" />
      </div>
    );
  }

  if (resource.status === "error") {
    return (
      <div>
        <PageHeading title="Notifications" description="Updates on your matches and messages." />
        <EmptyState
          icon={RefreshCw}
          title="We couldn't load your notifications"
          actions={
            <Button size="lg" onClick={resource.reload}>
              <RefreshCw data-icon="inline-start" aria-hidden="true" /> Try again
            </Button>
          }
        >
          <p role="alert">{errorMessage(resource.error)}</p>
        </EmptyState>
      </div>
    );
  }

  const { notifications, unreadCount } = resource.data;

  return (
    <div>
      <PageHeading
        title="Notifications"
        description="Updates on mutual matches and new messages."
        actions={
          unreadCount > 0 ? (
            <Button variant="outline" size="lg" disabled={markingAll} onClick={handleMarkAllRead}>
              <CheckCheck data-icon="inline-start" aria-hidden="true" />
              {markingAll ? "Marking…" : "Mark all as read"}
            </Button>
          ) : null
        }
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          actions={
            <LinkButton href={ROUTES.discover} variant="default">
              Discover flatmates
            </LinkButton>
          }
        >
          <p>When you get a new match or message, we&apos;ll notify you here.</p>
        </EmptyState>
      ) : (
        <ul className="space-y-3" aria-label="Notifications">
          {notifications.map((n) => {
            const href = notificationHref(n);
            const Icon = n.type === "NEW_MATCH" ? HeartHandshake : MessageCircle;
            return (
              <li
                key={n.notificationId}
                className={`rounded-3xl bg-white p-4 shadow-soft ring-1 transition-colors ${
                  n.isRead ? "ring-ink/5" : "ring-coral/30 bg-coral-tint/15"
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className={`grid size-10 shrink-0 place-items-center rounded-2xl ${
                      n.type === "NEW_MATCH" ? "bg-green-tint text-green-ink" : "bg-coral-tint text-coral-ink"
                    }`}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-heading text-base font-bold text-ink">{n.title}</p>
                      <div className="flex items-center gap-2">
                        {!n.isRead ? <Badge variant="coral">Unread</Badge> : null}
                        <span className="text-xs text-ink-soft">{formatDateTime(n.createdAt)}</span>
                      </div>
                    </div>
                    <p className="mt-1 text-sm text-ink-soft">{n.body}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {href ? (
                        <Button
                          asChild
                          size="sm"
                          onClick={() => {
                            if (!n.isRead) void handleMarkRead(n.notificationId);
                          }}
                        >
                          <Link href={href}>{n.type === "NEW_MATCH" ? "View match" : "Open chat"}</Link>
                        </Button>
                      ) : null}
                      {!n.isRead ? (
                        <Button type="button" variant="ghost" size="sm" onClick={() => void handleMarkRead(n.notificationId)}>
                          Mark as read
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
