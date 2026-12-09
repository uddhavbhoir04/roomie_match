import { create } from "zustand";
import { getUnreadMessageCount } from "@/services/chat.service";
import { getUnreadNotificationCount } from "@/services/notifications.service";
export const useChatStore = create()((set) => ({
    unreadMessagesCount: 0,
    unreadNotificationsCount: 0,
    socketStatus: "disconnected",
    setUnreadMessagesCount: (count) => set({ unreadMessagesCount: Math.max(0, count) }),
    setUnreadNotificationsCount: (count) => set({ unreadNotificationsCount: Math.max(0, count) }),
    incrementUnreadNotifications: () => set((s) => ({ unreadNotificationsCount: s.unreadNotificationsCount + 1 })),
    setSocketStatus: (socketStatus) => set({ socketStatus }),
    refreshCounts: async () => {
        try {
            const [messages, notifications] = await Promise.all([
                getUnreadMessageCount(),
                getUnreadNotificationCount(),
            ]);
            set({ unreadMessagesCount: messages, unreadNotificationsCount: notifications });
        }
        catch {
            // Ignore transient errors during background badge sync.
        }
    },
    reset: () => set({ unreadMessagesCount: 0, unreadNotificationsCount: 0, socketStatus: "disconnected" }),
}));
