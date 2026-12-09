"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Flag, LayoutDashboard, ShieldAlert, ShieldCheck, Sparkles, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";

const ADMIN_NAV = [
  { href: ROUTES.admin, label: "Overview", icon: LayoutDashboard, exact: true },
  { href: ROUTES.adminVerifications, label: "Verifications", icon: ShieldCheck },
  { href: ROUTES.adminReports, label: "Reports", icon: Flag },
  { href: ROUTES.adminListings, label: "Listings", icon: Building2 },
  { href: ROUTES.adminAssistedMatching, label: "Assisted", icon: Sparkles },
  { href: ROUTES.adminUsers, label: "Users", icon: Users },
];

export function AdminShell({ children }) {
  const user = useAuthStore((s) => s.user);
  const pathname = usePathname();
  const isAdmin = user?.role === "admin" || user?.role === "super_admin";

  if (!isAdmin) {
    return (
      <div className="container-page flex min-h-[60vh] items-center justify-center py-10">
        <section className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-soft ring-1 ring-ink/5">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-coral-tint text-coral-ink">
            <ShieldAlert className="size-7" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-heading text-2xl font-extrabold text-ink">Access denied</h1>
          <p className="mt-2 text-sm text-ink-soft">
            This area is restricted to authorized RoomieMatch administrators.
          </p>
          <Button asChild size="lg" className="mt-6 w-full">
            <Link href={ROUTES.discover}>Return to RoomieMatch</Link>
          </Button>
        </section>
      </div>
    );
  }

  return (
    <div className="container-page flex flex-col gap-6 py-6 lg:flex-row lg:gap-8 lg:py-8">
      <aside className="shrink-0 lg:w-56" aria-label="Admin navigation">
        <nav aria-label="Admin sections">
          <ul className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {ADMIN_NAV.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-2.5 rounded-2xl px-3.5 text-sm font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      active ? "bg-white text-ink shadow-soft ring-1 ring-ink/5" : "text-ink-soft hover:bg-sand hover:text-ink",
                    )}
                  >
                    <item.icon className={cn("size-4.5", active && "text-coral")} aria-hidden="true" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
