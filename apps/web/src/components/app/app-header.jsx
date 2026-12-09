"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Bookmark, Building2, Compass, HeartHandshake, Home, LogOut, MessageCircle, PlusCircle, Settings2, Shield, ShieldCheck, SlidersHorizontal, Sparkles, UserCheck, UserCog, UserRound } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { isNavActive, MATCHING_NAV } from "@/components/matching/nav-items";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, } from "@/components/ui/dropdown-menu";
import { useLogout } from "@/hooks/use-logout";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import { useChatStore } from "@/store/chat-store";
import { UserAvatar } from "./user-avatar";
export function AppHeader() {
    const user = useAuthStore((s) => s.user);
    const { logout, pending } = useLogout();
    const pathname = usePathname();
    // Matching links make no sense mid-onboarding (those pages need a complete profile).
    const showNav = !pathname.startsWith(ROUTES.onboarding);
    // Discovery/chat pages have their own sidebar on large screens.
    const inMatching = MATCHING_NAV.slice(0, 4).some((item) => isNavActive(item, pathname)) ||
        pathname.startsWith(ROUTES.notifications);
    return (<header className="sticky top-0 z-40 border-b border-border/70 bg-cream/90 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />
        {showNav ? (<nav aria-label="Primary" className={cn("hidden items-center gap-1 md:flex", inMatching && "lg:hidden")}>
            {MATCHING_NAV.slice(0, 4).map((item) => {
                const active = isNavActive(item, pathname);
                return (<Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={cn("inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50", active ? "bg-white text-ink shadow-soft" : "text-ink-soft hover:bg-sand hover:text-ink")}>
                  <item.icon className={cn("size-4", active && "text-coral")} aria-hidden="true"/>
                  {item.label}
                </Link>);
            })}
            <Link
              href={ROUTES.discoverProperties}
              aria-current={pathname.startsWith(ROUTES.discoverProperties) ? "page" : undefined}
              className={cn(
                "inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                pathname.startsWith(ROUTES.discoverProperties) ? "bg-white text-ink shadow-soft" : "text-ink-soft hover:bg-sand hover:text-ink",
              )}
            >
              <Home className={cn("size-4", pathname.startsWith(ROUTES.discoverProperties) && "text-coral")} aria-hidden="true"/>
              Find Rooms
            </Link>
          </nav>) : null}
        <div className="flex items-center gap-1.5">
        {showNav ? <NotificationsLink /> : null}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-full p-1 pr-1 transition-colors outline-none hover:bg-sand focus-visible:ring-3 focus-visible:ring-ring/50 sm:pr-3" aria-label="Account menu">
            <UserAvatar name={user?.fullName} className="size-9 text-sm"/>
            <span className="hidden max-w-40 truncate text-sm font-semibold text-ink sm:block">{user?.fullName}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60 rounded-xl p-1.5">
            <DropdownMenuLabel className="px-2 py-1.5">
              <span className="block truncate text-sm font-semibold text-ink">{user?.fullName}</span>
              <span className="block truncate text-xs font-normal text-muted-foreground">{user?.email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {showNav ? (<>
                <DropdownMenuItem asChild className="min-h-10">
                  <Link href={ROUTES.discover}>
                    <Compass aria-hidden="true"/> Discover Roommates
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="min-h-10">
                  <Link href={ROUTES.recommendations}>
                    <Sparkles aria-hidden="true"/> Smart Recommendations
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="min-h-10">
                  <Link href={ROUTES.assistedMatching}>
                    <UserCheck aria-hidden="true"/> Assisted Matching
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="min-h-10">
                  <Link href={ROUTES.discoverProperties}>
                    <Home aria-hidden="true"/> Find Rooms
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="min-h-10">
                  <Link href={ROUTES.myListings}>
                    <Building2 aria-hidden="true"/> My Listings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="min-h-10">
                  <Link href={ROUTES.createListing}>
                    <PlusCircle aria-hidden="true"/> Post a Room
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="min-h-10">
                  <Link href={ROUTES.savedListings}>
                    <Bookmark aria-hidden="true"/> Saved Properties
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="min-h-10">
                  <Link href={ROUTES.matches}>
                    <HeartHandshake aria-hidden="true"/> Matches
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="min-h-10">
                  <Link href={ROUTES.chat}>
                    <MessageCircle aria-hidden="true"/> Chat
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="min-h-10">
                  <Link href={ROUTES.notifications}>
                    <Bell aria-hidden="true"/> Notifications
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="min-h-10">
                  <Link href={ROUTES.saved}>
                    <Bookmark aria-hidden="true"/> Saved profiles
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>) : null}
            <DropdownMenuItem asChild className="min-h-10">
              <Link href={ROUTES.profile}>
                <UserRound aria-hidden="true"/> My profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="min-h-10">
              <Link href={ROUTES.editProfile}>
                <Settings2 aria-hidden="true"/> Edit profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="min-h-10">
              <Link href={ROUTES.editLifestyle}>
                <SlidersHorizontal aria-hidden="true"/> Lifestyle & preferences
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="min-h-10">
              <Link href={ROUTES.verification}>
                <ShieldCheck aria-hidden="true"/> Identity verification
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="min-h-10">
              <Link href={ROUTES.safety}>
                <Shield aria-hidden="true"/> Safety guidelines
              </Link>
            </DropdownMenuItem>
            {user?.role === "admin" || user?.role === "super_admin" ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild className="min-h-10">
                  <Link href={ROUTES.admin}>
                    <UserCog aria-hidden="true"/> Admin moderation
                  </Link>
                </DropdownMenuItem>
              </>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="min-h-10" disabled={pending} onSelect={() => void logout()}>
              <LogOut aria-hidden="true"/> {pending ? "Logging out…" : "Log out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
      </div>
    </header>);
}
function NotificationsLink() {
    const unreadNotifications = useChatStore((s) => s.unreadNotificationsCount);
    return (<Link href={ROUTES.notifications} aria-label={unreadNotifications > 0 ? `Notifications (${unreadNotifications} unread)` : "Notifications"} className="relative grid size-10 place-items-center rounded-full text-ink-soft transition-colors outline-none hover:bg-sand hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50">
      <Bell className="size-5" aria-hidden="true"/>
      {unreadNotifications > 0 ? (<span className="absolute top-1 right-1 inline-flex min-w-4 items-center justify-center rounded-full bg-coral px-1 text-[10px] font-bold text-white">
          {unreadNotifications > 99 ? "99+" : unreadNotifications}
        </span>) : null}
    </Link>);
}
