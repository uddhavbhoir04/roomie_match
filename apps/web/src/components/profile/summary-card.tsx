import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { SummaryRow } from "@/lib/summaries";

interface SummaryCardProps {
  title: string;
  icon?: LucideIcon;
  rows: SummaryRow[];
  editHref?: string;
  onEdit?: () => void;
  editLabel?: string;
}

export function SummaryCard({ title, icon: Icon, rows, editHref, onEdit, editLabel = "Edit" }: SummaryCardProps) {
  const editButton = editHref ? (
    <Button asChild variant="ghost" size="sm" className="text-coral-ink">
      <Link href={editHref} aria-label={`${editLabel} ${title}`}>
        <Pencil data-icon="inline-start" aria-hidden="true" />
        {editLabel}
      </Link>
    </Button>
  ) : onEdit ? (
    <Button type="button" variant="ghost" size="sm" className="text-coral-ink" onClick={onEdit} aria-label={`${editLabel} ${title}`}>
      <Pencil data-icon="inline-start" aria-hidden="true" />
      {editLabel}
    </Button>
  ) : null;

  return (
    <section aria-label={title} className="rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-lg font-bold text-ink">
          {Icon ? (
            <span className="grid size-9 place-items-center rounded-xl bg-coral-tint text-coral-ink">
              <Icon className="size-4.5" aria-hidden="true" />
            </span>
          ) : null}
          {title}
        </h2>
        {editButton}
      </div>
      <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label} className="min-w-0">
            <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{row.label}</dt>
            <dd className="mt-0.5 text-[0.9375rem] font-medium break-words text-ink">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
