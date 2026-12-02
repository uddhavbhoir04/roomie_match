import { AlertTriangle, CheckCircle2, Info, Sparkles } from "lucide-react";

import { CompatibilityRing } from "@/components/roommate/compatibility-ring";
import { CATEGORY_LABELS, scoreBand } from "@/lib/roommate-display";
import { cn } from "@/lib/utils";
import { CATEGORY_KEYS, type Compatibility } from "@/schemas/matching";

/**
 * Renders the server's compatibility result as-is. The frontend never computes or adjusts scores.
 */

const TONE_BAR: Record<ReturnType<typeof scoreBand>["tone"], string> = {
  great: "bg-green",
  good: "bg-coral",
  fair: "bg-lavender",
  low: "bg-ink-subtle",
};

/** Big score with ring and band label. */
export function CompatibilityScore({ score, size = 72, caption = "compatible" }: { score: number; size?: number; caption?: string }) {
  const band = scoreBand(score);
  return (
    <div className="flex items-center gap-3">
      <CompatibilityRing value={score} size={size} label={`compatible — ${band.label.toLowerCase()}`} />
      <div>
        <p className="font-heading text-2xl font-extrabold text-ink">
          {score}% <span className="text-base font-bold text-ink-soft">{caption}</span>
        </p>
        <p className="text-sm font-medium text-ink-soft">{band.label}</p>
      </div>
    </div>
  );
}

export function CompatibilityBreakdown({ breakdown, className }: { breakdown: Compatibility["breakdown"]; className?: string }) {
  return (
    <ul className={cn("space-y-3", className)} aria-label="Compatibility by category">
      {CATEGORY_KEYS.map((key) => {
        const value = breakdown[key];
        const label = CATEGORY_LABELS[key];
        return (
          <li key={key}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-ink">{label}</span>
              <span className={cn("shrink-0 font-semibold tabular-nums", value === null ? "text-xs text-ink-soft" : "text-ink")}>
                {value === null ? "Not enough info" : `${value}%`}
              </span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-sand"
              role="meter"
              aria-label={label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={value ?? undefined}
              aria-valuetext={value === null ? "Not enough information" : `${value}%`}
            >
              {value !== null ? (
                <div className={cn("h-full rounded-full", TONE_BAR[scoreBand(value).tone])} style={{ width: `${Math.max(4, value)}%` }} />
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** "Why you match" + "Potential differences", using the server's own sentences. */
export function CompatibilityReasons({ compatibility, headingLevel = 3 }: { compatibility: Compatibility; headingLevel?: 2 | 3 }) {
  const H = `h${headingLevel}` as "h2" | "h3";
  const { strengths, potentialConflicts, missingCategories } = compatibility;
  return (
    <div className="space-y-5">
      <div>
        <H className="flex items-center gap-2 text-sm font-bold text-ink">
          <Sparkles className="size-4 text-green" aria-hidden="true" /> Why you match
        </H>
        {strengths.length ? (
          <ul className="mt-2 space-y-1.5">
            {strengths.map((s) => (
              <li key={s} className="flex gap-2 text-sm text-ink">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-green" aria-hidden="true" />
                {s}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-ink-soft">No standout similarities yet — look at the breakdown for details.</p>
        )}
      </div>
      <div>
        <H className="flex items-center gap-2 text-sm font-bold text-ink">
          <AlertTriangle className="size-4 text-coral-ink" aria-hidden="true" /> Potential differences
        </H>
        {potentialConflicts.length ? (
          <ul className="mt-2 space-y-1.5">
            {potentialConflicts.map((c) => (
              <li key={c} className="flex gap-2 text-sm text-ink">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-coral" aria-hidden="true" />
                {c}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-ink-soft">Nothing major — your answers line up well.</p>
        )}
      </div>
      {missingCategories.length ? (
        <p className="flex gap-2 rounded-2xl bg-sand/70 px-3 py-2.5 text-xs text-ink-soft">
          <Info className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          Some answers are missing, so those categories count as neutral in the score.
        </p>
      ) : null}
    </div>
  );
}

/** Full panel: score, explanation, breakdown and reasons. */
export function CompatibilityPanel({
  compatibility,
  title = "Compatibility",
  className,
}: {
  compatibility: Compatibility;
  title?: string;
  className?: string;
}) {
  return (
    <section aria-label={title} className={cn("rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5 sm:p-6", className)}>
      <h2 className="text-xs font-bold tracking-wide text-ink-soft uppercase">{title}</h2>
      <div className="mt-3">
        <CompatibilityScore score={compatibility.compatibilityScore} />
      </div>
      {compatibility.explanation ? <p className="mt-4 text-sm text-ink">{compatibility.explanation}</p> : null}
      <CompatibilityBreakdown breakdown={compatibility.breakdown} className="mt-5" />
      <div className="mt-6 border-t border-border pt-5">
        <CompatibilityReasons compatibility={compatibility} />
      </div>
    </section>
  );
}
