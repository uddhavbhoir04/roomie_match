"use client";

import { Lock, ShieldAlert } from "lucide-react";

import { ChipSelect } from "@/components/forms/chip-select";
import { FieldError } from "@/components/forms/field";
import { SegmentedControl } from "@/components/forms/segmented-control";
import { TimeSelect } from "@/components/forms/time-select";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { IMPORTANCE_OPTIONS, type PreferenceMeta } from "@/constants/options";
import { cn } from "@/lib/utils";
import type { PreferenceDraft } from "@/schemas/onboarding";

interface PreferenceCardProps {
  meta: PreferenceMeta;
  draft: PreferenceDraft;
  onChange: (draft: PreferenceDraft) => void;
  /** Already saved on the server — the API has no delete, so it can't be switched off here. */
  locked?: boolean;
  error?: string;
}

export function PreferenceCard({ meta, draft, onChange, locked, error }: PreferenceCardProps) {
  const id = `pref-${meta.key}`;
  const set = (patch: Partial<PreferenceDraft>) => onChange({ ...draft, ...patch });

  return (
    <article
      aria-labelledby={`${id}-title`}
      className={cn(
        "rounded-2xl border bg-white p-4 transition-[border-color,box-shadow] sm:p-5",
        draft.enabled ? "border-coral/40 shadow-soft" : "border-border",
        draft.enabled && draft.isNonNegotiable && "border-coral ring-1 ring-coral/30",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 id={`${id}-title`} className="text-base font-bold text-ink">
            {meta.title}
          </h3>
          {!draft.enabled ? <p className="text-sm text-muted-foreground">Doesn&apos;t matter to me</p> : null}
        </div>
        <label className="flex shrink-0 items-center gap-2 text-sm font-medium text-ink-soft">
          {locked ? <Lock className="size-3.5" aria-hidden="true" /> : null}
          <span className="sr-only sm:not-sr-only">{draft.enabled ? "Matters" : "Include"}</span>
          <Switch
            checked={draft.enabled}
            disabled={locked}
            onCheckedChange={(enabled) => set({ enabled })}
            aria-label={`${meta.title}: matters to me`}
          />
        </label>
      </div>

      {draft.enabled ? (
        <div className="mt-4 space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-medium text-ink-soft" id={`${id}-prompt`}>
              {meta.prompt}
            </p>
            {meta.kind === "time" ? (
              <TimeSelect value={typeof draft.value === "string" ? draft.value : undefined} onChange={(value) => set({ value })} aria-labelledby={`${id}-prompt`} />
            ) : null}
            {meta.kind === "choice" && meta.options ? (
              <ChipSelect ariaLabel={meta.prompt} options={meta.options} value={Array.isArray(draft.value) ? draft.value : []} onChange={(value) => set({ value })} />
            ) : null}
            {meta.kind === "single" && meta.options ? (
              <SegmentedControl
                name={`${id}-value`}
                ariaLabel={meta.prompt}
                options={meta.options}
                value={typeof draft.value === "string" ? draft.value : "any"}
                onChange={(value) => set({ value })}
              />
            ) : null}
            {meta.kind === "range" && typeof draft.value === "object" && !Array.isArray(draft.value) ? (
              <AgeRange value={draft.value} onChange={(value) => set({ value })} id={id} />
            ) : null}
            {error ? <FieldError>{error}</FieldError> : null}
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-ink-soft">How important is this?</p>
            <SegmentedControl
              name={`${id}-importance`}
              ariaLabel={`${meta.title} importance`}
              options={IMPORTANCE_OPTIONS}
              value={draft.importanceLevel}
              onChange={(importanceLevel) => set({ importanceLevel })}
            />
          </div>

          <label
            className={cn(
              "flex cursor-pointer items-start justify-between gap-3 rounded-xl p-3 transition-colors",
              draft.isNonNegotiable ? "bg-coral-tint/60" : "bg-sand/70",
            )}
          >
            <span className="flex items-start gap-2.5">
              <ShieldAlert className={cn("mt-0.5 size-4 shrink-0", draft.isNonNegotiable ? "text-coral-ink" : "text-ink-soft")} aria-hidden="true" />
              <span>
                <span className="block text-sm font-semibold text-ink">Non-negotiable</span>
                <span className="block text-xs text-muted-foreground">People who don&apos;t fit this won&apos;t be recommended to you.</span>
              </span>
            </span>
            <Switch
              checked={draft.isNonNegotiable}
              onCheckedChange={(isNonNegotiable) =>
                set(isNonNegotiable ? { isNonNegotiable, importanceLevel: "very_important" } : { isNonNegotiable })
              }
              aria-label={`${meta.title}: non-negotiable`}
            />
          </label>
        </div>
      ) : null}
    </article>
  );
}

function AgeRange({ id, value, onChange }: { id: string; value: { min: number; max: number }; onChange: (v: { min: number; max: number }) => void }) {
  const num = (s: string) => (s === "" ? Number.NaN : Number(s));
  return (
    <div className="flex items-center gap-3">
      <Input
        type="number"
        inputMode="numeric"
        min={18}
        max={99}
        aria-label="Minimum age"
        id={`${id}-min`}
        className="w-24"
        value={Number.isNaN(value.min) ? "" : value.min}
        onChange={(e) => onChange({ ...value, min: num(e.target.value) })}
      />
      <span className="text-sm text-muted-foreground">to</span>
      <Input
        type="number"
        inputMode="numeric"
        min={18}
        max={99}
        aria-label="Maximum age"
        className="w-24"
        value={Number.isNaN(value.max) ? "" : value.max}
        onChange={(e) => onChange({ ...value, max: num(e.target.value) })}
      />
      <span className="text-sm text-muted-foreground">years</span>
    </div>
  );
}
