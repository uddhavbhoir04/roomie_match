"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect } from "react";
import { ArrowRight, ClipboardList } from "lucide-react";

import { LoadError } from "@/components/app/load-error";
import { PageLoader } from "@/components/app/page-loader";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useChatConnection } from "@/hooks/use-chat-socket";
import { useResource } from "@/hooks/use-resource";
import { errorMessage } from "@/lib/api/errors";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { Profile } from "@/schemas/api";
import { getMyProfile } from "@/services/profile.service";
import { useAuthStore } from "@/store/auth-store";
import { useChatStore } from "@/store/chat-store";
import { useDiscoveryStore } from "@/store/discovery-store";

import { isNavActive, MATCHING_NAV } from "./nav-items";
import { ActivityStats } from "./activity-stats";

interface ViewerContextValue {
  /** The signed-in user's own profile (city, budget, photo) — used for headers and the match screen. */
  viewer: Profile;
}

const ViewerContext = createContext<ViewerContextValue | null>(null);

export function useViewer(): ViewerContextValue {
  const ctx = useContext(ViewerContext);
  if (!ctx) throw new Error("useViewer must be used inside <MatchingShell>");
  return ctx;
}

/**
 * Layout for discovery, matches and saved profiles:
 * - requires a 100% complete profile (otherwise sends the user to onboarding);
 * - desktop: left sidebar with navigation and activity counts; mobile: bottom navigation.
 * Authentication itself is enforced by the parent (app) layout's ProtectedRoute and by the API.
 */
export function MatchingShell({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const router = useRouter();
  const viewer = useResource(user?.id ?? null, () => getMyProfile());

  useEffect(() => {
    if (user) useDiscoveryStore.getState().bindOwner(user.id);
  }, [user]);

  const incomplete = viewer.status === "ready" && viewer.data.profileCompletionPercentage < 100;
  useChatConnection(viewer.status === "ready" && !incomplete);
  useEffect(() => {
    if (incomplete) router.replace(ROUTES.onboarding);
  }, [incomplete, router]);

  if (viewer.status === "loading") return <PageLoader label="Loading RoomieMatch…" />;
  if (viewer.status === "error") return <LoadError message={errorMessage(viewer.error)} onRetry={viewer.reload} />;
  if (incomplete) return <IncompleteProfileNotice percentage={viewer.data.profileCompletionPercentage} redirecting />;

  return (
    <ViewerContext.Provider value={{ viewer: viewer.data }}>
      <div className="container-page flex gap-8 pb-24 md:pb-10 lg:py-8">
        <aside className="sticky top-24 hidden h-fit w-56 shrink-0 space-y-6 lg:block" aria-label="Matching">
          <SidebarNav />
          <ActivityStats />
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      <BottomNav />
    </ViewerContext.Provider>
  );
}

function SidebarNav() {
  const pathname = usePathname();
  const unreadMessagesCount = useChatStore((s) => s.unreadMessagesCount);
  return (
    <nav aria-label="Main">
      <ul className="space-y-1">
        {MATCHING_NAV.map((item) => {
          const active = isNavActive(item, pathname);
          const showBadge = item.href === ROUTES.chat && unreadMessagesCount > 0;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center justify-between gap-3 rounded-2xl px-3.5 text-[0.9375rem] font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  active ? "bg-white text-ink shadow-soft ring-1 ring-ink/5" : "text-ink-soft hover:bg-sand hover:text-ink",
                )}
              >
                <span className="flex items-center gap-3">
                  <item.icon className={cn("size-5", active ? "text-coral" : "")} aria-hidden="true" />
                  {item.label}
                </span>
                {showBadge ? (
                  <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-coral px-1.5 py-0.5 text-[11px] font-bold text-white">
                    {unreadMessagesCount > 99 ? "99+" : unreadMessagesCount}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Mobile/tablet bottom navigation (hidden on desktop, where the sidebar takes over). */
function BottomNav() {
  const pathname = usePathname();
  const unreadMessagesCount = useChatStore((s) => s.unreadMessagesCount);
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {MATCHING_NAV.map((item) => {
          const active = isNavActive(item, pathname);
          const showBadge = item.href === ROUTES.chat && unreadMessagesCount > 0;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold outline-none focus-visible:bg-sand",
                  active ? "text-ink" : "text-ink-soft",
                )}
              >
                <span className="relative">
                  <item.icon className={cn("size-5.5", active ? "text-coral" : "")} aria-hidden="true" />
                  {showBadge ? (
                    <span className="absolute -top-1.5 -right-2.5 inline-flex min-w-4 items-center justify-center rounded-full bg-coral px-1 text-[10px] font-bold text-white">
                      {unreadMessagesCount > 99 ? "99+" : unreadMessagesCount}
                    </span>
                  ) : null}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Shown when matching needs a complete profile (on entry, or if the API answers 403 PROFILE_INCOMPLETE). */
export function IncompleteProfileNotice({ percentage, redirecting = false }: { percentage?: number; redirecting?: boolean }) {
  return (
    <div className="container-page flex min-h-[60vh] items-center justify-center py-10">
      <section
        role={redirecting ? "status" : undefined}
        aria-labelledby="incomplete-title"
        className="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-soft ring-1 ring-ink/5 sm:p-8"
      >
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-coral-tint text-coral-ink">
          <ClipboardList className="size-6" aria-hidden="true" />
        </span>
        <h1 id="incomplete-title" className="mt-5 text-2xl font-bold text-ink">
          Finish your profile to start matching
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We match flatmates on lifestyle, budget and location, so we need your full profile before showing you anyone.
        </p>
        {percentage !== undefined ? (
          <div className="mt-5 text-left">
            <div className="mb-1.5 flex justify-between text-xs font-semibold text-ink-soft">
              <span>Profile complete</span>
              <span>{percentage}%</span>
            </div>
            <Progress value={percentage} aria-label={`Profile ${percentage}% complete`} />
          </div>
        ) : null}
        <Button asChild size="lg" className="mt-6 w-full">
          <Link href={ROUTES.onboarding}>
            {redirecting ? "Taking you to your profile setup…" : "Complete my profile"}
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
      </section>
    </div>
  );
}
