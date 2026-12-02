import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Generic friendly empty / end state. */
export function EmptyState({
  icon: Icon,
  title,
  children,
  actions,
  className,
}: {
  icon: LucideIcon;
  title: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-[1.75rem] bg-white px-6 py-10 text-center shadow-soft ring-1 ring-ink/5 sm:px-10", className)}>
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-lavender-tint text-lavender-ink">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-xl font-bold text-ink sm:text-2xl">{title}</h2>
      {children ? <div className="mx-auto mt-2 max-w-md text-sm text-ink-soft">{children}</div> : null}
      {actions ? <div className="mt-6 flex flex-col items-center justify-center gap-2.5 sm:flex-row sm:flex-wrap">{actions}</div> : null}
    </section>
  );
}

export function LinkButton({ href, children, variant = "outline" }: { href: string; children: React.ReactNode; variant?: "outline" | "default" | "dark" }) {
  return (
    <Button asChild size="lg" variant={variant} className={variant === "outline" ? "bg-white" : undefined}>
      <Link href={href}>{children}</Link>
    </Button>
  );
}

export function DeckSkeleton() {
  return (
    <div role="status" aria-label="Loading profiles" className="overflow-hidden rounded-[1.75rem] bg-white shadow-soft ring-1 ring-ink/5">
      <Skeleton className="aspect-[16/9] w-full rounded-none sm:aspect-[16/8]" />
      <div className="space-y-4 p-5">
        <Skeleton className="h-7 w-2/5" />
        <Skeleton className="h-4 w-1/3" />
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
        <div className="flex gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-6 w-20 rounded-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ListSkeleton({ count = 6, label = "Loading" }: { count?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-3xl bg-white p-4 shadow-soft ring-1 ring-ink/5">
          <div className="flex items-center gap-3">
            <Skeleton className="size-14 rounded-2xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-3.5 w-2/3" />
            </div>
          </div>
          <Skeleton className="mt-4 h-9 w-full rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function PageHeading({ title, description, actions }: { title: string; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 pt-6 sm:flex-row sm:items-end sm:justify-between lg:pt-0">
      <div>
        <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1 text-sm text-ink-soft">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
