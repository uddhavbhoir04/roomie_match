"use client";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { ROUTES } from "@/lib/routes";
import { logout } from "@/services/auth.service";
import { clearDiscoveryState } from "@/store/discovery-store";
import { clearOnboardingDraft } from "@/store/onboarding-store";
export function useLogout() {
    const router = useRouter();
    const [pending, setPending] = useState(false);
    const run = useCallback(async () => {
        setPending(true);
        try {
            await logout();
            toast.success("You've been logged out");
        }
        catch {
            // The local session is cleared even if the network call failed.
            toast.message("Logged out on this device", { description: "We couldn't reach the server to end the session everywhere." });
        }
        finally {
            clearOnboardingDraft();
            clearDiscoveryState();
            setPending(false);
            router.replace(ROUTES.login);
        }
    }, [router]);
    return { logout: run, pending };
}
