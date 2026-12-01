import { ShieldAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { labelFor, preferenceMeta } from "@/constants/options";
import { preferenceValueText } from "@/lib/summaries";
import type { PreferenceDraft } from "@/schemas/onboarding";

type Item = Pick<PreferenceDraft, "key" | "value" | "importanceLevel" | "isNonNegotiable">;

/** Read-only list of roommate preferences with importance and non-negotiable badges. */
export function PreferencesList({ items, emptyText = "No preferences saved yet." }: { items: Item[]; emptyText?: string }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  return (
    <ul className="divide-y divide-border">
      {items.map((p) => (
        <li key={p.key} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">{preferenceMeta(p.key)?.title ?? p.key}</p>
            <p className="text-sm text-muted-foreground">{preferenceValueText(p.key, p.value)}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-1.5">
            <Badge variant={p.importanceLevel === "very_important" ? "coral" : p.importanceLevel === "important" ? "lavender" : "sand"} className="h-6 px-2.5">
              {labelFor("importanceLevel", p.importanceLevel)}
            </Badge>
            {p.isNonNegotiable ? (
              <Badge className="h-6 bg-ink px-2.5 text-white">
                <ShieldAlert aria-hidden="true" />
                Non-negotiable
              </Badge>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
