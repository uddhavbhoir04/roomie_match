"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Bookmark, Compass, HeartHandshake, LogOut, Settings2, SlidersHorizontal, UserRound } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { isNavActive, MATCHING_NAV } from "@/components/matching/nav-items";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLogout } from "@/hooks/use-logout";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";

import { UserAvatar } from "./user-avatar";

export function AppHeader() {
  const user = useAuthStore((s) => s.user);
  const { logout, pending } = useLogout();
  const pathname = usePathname();
  // Matching links make no sense mid-onboarding (those pages need a complete profile).
  const showNav = !pathname.startsWith(ROUTES.onboarding);
  // Discovery pages have their own sidebar on large screens.
  const inMatching = MATCHING_NAV.slice(0, 3).some((item) => isNavActive(item, pathname));

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-cream/90 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />
        {showNav ? (
          <nav aria-label="Primary" className={cn("hidden items-center gap-1 md:flex", inMatching && "lg:hidden")}>
            {MATCHING_NAV.slice(0, 3).map((item) => {
              const active = isNavActive(item, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    active ? "bg-white text-ink shadow-soft" : "text-ink-soft hover:bg-sand hover:text-ink",
                  )}
                >
                  <item.icon className={cn("size-4", active && "text-coral")} aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}
        <div className="flex items-center gap-1.5">
        {showNav ? <NotificationsPlaceholder /> : null}
        <DropdownMenu>
          <DropdownMenuTrigger
            className="flex items-center gap-2.5 rounded-full p-1 pr-1 transition-colors outline-none hover:bg-sand focus-visible:ring-3 focus-visible:ring-ring/50 sm:pr-3"
            aria-label="Account menu"
          >
            <UserAvatar name={user?.fullName} className="size-9 text-sm" />
            <span className="hidden max-w-40 truncate text-sm font-semibold text-ink sm:block">{user?.fullName}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60 rounded-xl p-1.5">
            <DropdownMenuLabel className="px-2 py-1.5">
              <span className="block truncate text-sm font-semibold text-ink">{user?.fullName}</span>
              <span className="block truncate text-xs font-normal text-muted-foreground">{user?.email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {showNav ? (
              <>
                <DropdownMenuItem asChild className="min-h-10">
                  <Link href={ROUTES.discover}>
                    <Compass aria-hidden="true" /> Discover
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="min-h-10">
                  <Link href={ROUTES.matches}>
                    <HeartHandshake aria-hidden="true" /> Matches
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="min-h-10">
                  <Link href={ROUTES.saved}>
                    <Bookmark aria-hidden="true" /> Saved profiles
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            ) : null}
            <DropdownMenuItem asChild className="min-h-10">
              <Link href={ROUTES.profile}>
                <UserRound aria-hidden="true" /> My profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="min-h-10">
              <Link href={ROUTES.editProfile}>
                <Settings2 aria-hidden="true" /> Edit profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="min-h-10">
              <Link href={ROUTES.editLifestyle}>
                <SlidersHorizontal aria-hidden="true" /> Lifestyle & preferences
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="min-h-10" disabled={pending} onSelect={() => void logout()}>
              <LogOut aria-hidden="true" /> {pending ? "Logging out…" : "Log out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

/** Notifications don't exist yet (they arrive with chat) — an honest placeholder, not a fake inbox. */
function NotificationsPlaceholder() {
  return (
    <Popover>
      <PopoverTrigger
        className="grid size-10 place-items-center rounded-full text-ink-soft transition-colors outline-none hover:bg-sand hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50"
        aria-label="Notifications (coming soon)"
      >
        <Bell className="size-5" aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 rounded-xl p-4 text-sm">
        <p className="font-semibold text-ink">Notifications are coming soon</p>
        <p className="mt-1 text-ink-soft">For now, new matches appear under Matches.</p>
      </PopoverContent>
    </Popover>
  );
}
