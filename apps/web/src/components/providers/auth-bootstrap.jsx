"use client";
import { useEffect } from "react";
import { refreshSession } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
/**
 * Restores the session once per page load by exchanging the httpOnly refresh cookie
 * for an in-memory access token. Safe to mount in several layouts: it only runs while status is "idle".
 */
export function AuthBootstrap() {
    const status = useAuthStore((s) => s.status);
    useEffect(() => {
        if (status !== "idle")
            return;
        useAuthStore.getState().setStatus("loading");
        refreshSession()
            .then((session) => {
            if (!session)
                useAuthStore.getState().clear();
        })
            .catch(() => useAuthStore.getState().setStatus("error"));
    }, [status]);
    return null;
}
export function retrySessionRestore() {
    useAuthStore.getState().setStatus("idle");
}
