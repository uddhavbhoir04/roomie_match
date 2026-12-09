"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { resolvePostAuthRoute } from "@/lib/routes";
import { useAuthStore } from "@/store/auth-store";
/** On login/register pages: if a session already exists, send the user where they belong. */
export function GuestRedirect() {
    const status = useAuthStore((s) => s.status);
    const router = useRouter();
    const params = useSearchParams();
    const redirecting = useRef(false);
    useEffect(() => {
        if (status !== "authenticated" || redirecting.current)
            return;
        redirecting.current = true;
        void resolvePostAuthRoute(params.get("next")).then((to) => router.replace(to));
    }, [status, router, params]);
    return null;
}
