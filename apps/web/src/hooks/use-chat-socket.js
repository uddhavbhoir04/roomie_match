"use client";
import { useEffect } from "react";
import { connectChatSocket, disconnectChatSocket } from "@/lib/socket/chat-socket";
import { useAuthStore } from "@/store/auth-store";
import { useChatStore } from "@/store/chat-store";
/**
 * Maintains the authenticated Socket.IO connection and global unread badge counts.
 * Cleans up listeners and disconnects when the user logs out or unmounts.
 */
export function useChatConnection(enabled) {
    const accessToken = useAuthStore((s) => s.accessToken);
    const status = useAuthStore((s) => s.status);
    useEffect(() => {
        if (!enabled || status !== "authenticated" || !accessToken) {
            disconnectChatSocket();
            useChatStore.getState().reset();
            return;
        }
        const store = useChatStore.getState();
        void store.refreshCounts();
        store.setSocketStatus("connecting");
        const socket = connectChatSocket(accessToken);
        const onConnect = () => useChatStore.getState().setSocketStatus("connected");
        const onDisconnect = () => useChatStore.getState().setSocketStatus("disconnected");
        const onConnectError = () => useChatStore.getState().setSocketStatus("error");
        const onNotificationNew = () => useChatStore.getState().incrementUnreadNotifications();
        const onConversationUpdated = () => {
            void useChatStore.getState().refreshCounts();
        };
        socket.on("connect", onConnect);
        socket.on("disconnect", onDisconnect);
        socket.on("connect_error", onConnectError);
        socket.on("notification:new", onNotificationNew);
        socket.on("conversation:updated", onConversationUpdated);
        if (socket.connected) {
            store.setSocketStatus("connected");
        }
        return () => {
            socket.off("connect", onConnect);
            socket.off("disconnect", onDisconnect);
            socket.off("connect_error", onConnectError);
            socket.off("notification:new", onNotificationNew);
            socket.off("conversation:updated", onConversationUpdated);
        };
    }, [enabled, status, accessToken]);
}
