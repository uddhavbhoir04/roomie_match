"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { mainNav, siteConfig } from "@/lib/site-config";

import { Logo } from "./logo";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const close = () => setOpen(false);

  /**
   * The sheet locks body scroll while open, so an in-page hash jump fired during close is lost.
   * For same-page anchors, close first and scroll once the lock is released.
   */
  const onNavClick = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    const [path, hash] = href.split("#");
    if (!hash || (path || "/") !== pathname) {
      close();
      return;
    }
    event.preventDefault();
    close();
    window.setTimeout(() => {
      document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.pushState(null, "", `#${hash}`);
    }, 320);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          className="text-ink lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="size-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[85%] bg-cream p-0 sm:max-w-sm">
        <SheetHeader className="border-b border-border px-5 py-4">
          <SheetTitle asChild>
            <div>
              <Logo />
            </div>
          </SheetTitle>
          <SheetDescription className="sr-only">
            Site navigation
          </SheetDescription>
        </SheetHeader>
        <nav aria-label="Mobile" className="px-3">
          <ul className="flex flex-col">
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={(event) => onNavClick(event, item.href)}
                  className="flex rounded-xl px-3 py-3.5 text-lg font-medium text-ink outline-none hover:bg-sand focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto flex flex-col gap-3 border-t border-border p-5">
          <Button asChild size="xl" className="w-full">
            <Link href="/get-started" onClick={close}>
              Get Started
            </Link>
          </Button>
          <Button asChild size="xl" variant="outline" className="w-full">
            <Link href="/login" onClick={close}>
              Login
            </Link>
          </Button>
          <p className="pt-1 text-center text-sm text-muted-foreground">
            Launching first in {siteConfig.launchCity}
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
