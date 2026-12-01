"use client";

import Link from "next/link";
import { LogOut, Settings2, SlidersHorizontal, UserRound } from "lucide-react";

import { Logo } from "@/components/layout/logo";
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
import { useAuthStore } from "@/store/auth-store";

import { UserAvatar } from "./user-avatar";

export function AppHeader() {
  const user = useAuthStore((s) => s.user);
  const { logout, pending } = useLogout();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-cream/90 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />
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
    </header>
  );
}
