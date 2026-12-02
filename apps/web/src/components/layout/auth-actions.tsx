"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { UserAvatar } from "@/components/app/user-avatar";
import { Button } from "@/components/ui/button";
import { HOME_ROUTE, ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";

/**
 * Header actions on the public site, aware of the session restored by <AuthBootstrap>:
 * signed in → "Open app"; signed out → Login / Get Started.
 * While the session is still being restored, the buttons are kept invisible (same size) so
 * signed-in users never see a flash of "Login".
 */
export function AuthActions({ variant, onNavigate }: { variant: "header" | "sheet"; onNavigate?: () => void }) {
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const restoring = status === "idle" || status === "loading";

  if (status === "authenticated") {
    if (variant === "sheet") {
      return (
        <>
          <Button asChild size="xl" className="w-full">
            <Link href={HOME_ROUTE} onClick={onNavigate}>
              Open app <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild size="xl" variant="outline" className="w-full">
            <Link href={ROUTES.profile} onClick={onNavigate}>
              My profile
            </Link>
          </Button>
        </>
      );
    }
    return (
      <>
        <Link
          href={ROUTES.profile}
          className="hidden items-center gap-2 rounded-full p-1 pr-3 text-sm font-semibold text-ink outline-none hover:bg-sand focus-visible:ring-3 focus-visible:ring-ring/50 sm:inline-flex"
          aria-label={`My profile (${user?.fullName ?? "signed in"})`}
        >
          <UserAvatar name={user?.fullName} className="size-9 text-sm" />
          <span className="hidden max-w-32 truncate md:inline">{user?.fullName}</span>
        </Link>
        <Button asChild size="lg" className="hidden sm:inline-flex">
          <Link href={HOME_ROUTE}>
            Open app <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
      </>
    );
  }

  const hidden = restoring ? "invisible" : undefined;
  if (variant === "sheet") {
    return (
      <div className={cn("flex flex-col gap-3", hidden)} aria-hidden={restoring || undefined}>
        <Button asChild size="xl" className="w-full">
          <Link href="/register" onClick={onNavigate} tabIndex={restoring ? -1 : undefined}>
            Get Started
          </Link>
        </Button>
        <Button asChild size="xl" variant="outline" className="w-full">
          <Link href="/login" onClick={onNavigate} tabIndex={restoring ? -1 : undefined}>
            Login
          </Link>
        </Button>
      </div>
    );
  }
  return (
    <div className={cn("flex items-center gap-2", hidden)} aria-hidden={restoring || undefined}>
      <Button asChild variant="ghost" size="lg" className="hidden text-ink sm:inline-flex">
        <Link href="/login" tabIndex={restoring ? -1 : undefined}>
          Login
        </Link>
      </Button>
      <Button asChild size="lg" className="hidden sm:inline-flex">
        <Link href="/register" tabIndex={restoring ? -1 : undefined}>
          Get Started
        </Link>
      </Button>
    </div>
  );
}
