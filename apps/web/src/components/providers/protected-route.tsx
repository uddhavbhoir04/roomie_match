"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { WifiOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { loginUrl } from "@/lib/routes";
import { useAuthStore } from "@/store/auth-store";

import { retrySessionRestore } from "./auth-bootstrap";
import { PageLoader } from "../app/page-loader";

/**
 * Client-side guard for signed-in pages. This is a UX convenience only —
 * every API call is authorised by the backend regardless of what the UI shows.
 */
export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const status = useAuthStore((s) => s.status);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "anonymous") router.replace(loginUrl(pathname));
  }, [status, router, pathname]);

  if (status === "authenticated") return <>{children}</>;

  if (status === "error") {
    return (
      <div className="container-page flex min-h-[60vh] flex-col items-center justify-center text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-coral-tint text-coral-ink">
          <WifiOff className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-ink">We couldn&apos;t reach RoomieMatch</h1>
        <p className="mt-2 max-w-sm text-muted-foreground">Check your connection, then try again.</p>
        <Button size="lg" className="mt-6" onClick={retrySessionRestore}>
          Try again
        </Button>
      </div>
    );
  }

  return <PageLoader label={status === "anonymous" ? "Redirecting to login…" : "Loading your account…"} />;
}
