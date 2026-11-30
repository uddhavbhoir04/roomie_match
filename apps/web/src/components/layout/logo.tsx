import Link from "next/link";

import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn("size-8 shrink-0", className)}
    >
      <rect width="32" height="32" rx="10" fill="var(--rm-coral)" />
      <path
        d="M8 15.5 16 9l8 6.5V23a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z"
        fill="var(--rm-cream)"
      />
      <path
        d="M16 21.6s-3.6-2.2-3.6-4.6a1.9 1.9 0 0 1 3.6-.9 1.9 1.9 0 0 1 3.6.9c0 2.4-3.6 4.6-3.6 4.6z"
        fill="var(--rm-coral)"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex items-center gap-2 rounded-lg font-heading text-lg font-bold tracking-tight text-ink outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
      aria-label="RoomieMatch home"
    >
      <LogoMark />
      <span>
        Roomie<span className="text-coral-ink">Match</span>
      </span>
    </Link>
  );
}
