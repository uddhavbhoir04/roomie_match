"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Info, MapPin } from "lucide-react";
import { useState } from "react";

import { ChipSelect } from "@/components/forms/chip-select";
import { Field, fieldA11y } from "@/components/forms/field";
import { RupeeInput } from "@/components/forms/rupee-input";
import { SegmentedControl } from "@/components/forms/segmented-control";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CITIES, LOCALITIES } from "@/constants/enums";
import { DRINKING_OPTIONS, PET_OPTIONS, SMOKING_OPTIONS, WORK_MODE_OPTIONS } from "@/constants/options";
import {
  activeFilterCount,
  budgetFilterError,
  DEFAULT_FILTERS,
  MIN_COMPATIBILITY_STEPS,
  SLEEP_BUCKET_OPTIONS,
  SORT_LABELS,
  SORT_OPTIONS,
  type DiscoveryFilters,
} from "@/lib/discovery-filters";
import { ROUTES } from "@/lib/routes";
import { cityLabel } from "@/lib/summaries";
import { useDiscoveryStore } from "@/store/discovery-store";

import { useViewer } from "./matching-shell";

const plain = <V extends string>(o: { value: V; label: string }) => ({ value: o.value, label: o.label });

/**
 * Discovery filters. Each control maps 1:1 to a `GET /v1/discovery` query parameter.
 * Filters are remembered for this browser tab only — the API has no saved-filter endpoint yet.
 */
export function FiltersForm() {
  const router = useRouter();
  const { viewer } = useViewer();
  const stored = useDiscoveryStore((s) => s.filters);
  const setFilters = useDiscoveryStore((s) => s.setFilters);
  const [draft, setDraft] = useState<DiscoveryFilters>(stored);
  const budgetError = budgetFilterError(draft);
  const count = activeFilterCount(draft);

  const update = <K extends keyof DiscoveryFilters>(key: K, value: DiscoveryFilters[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const city = viewer.city ?? "mumbai";
  const allLocalities = LOCALITIES[city] ?? [];
  const mine = allLocalities.filter((l) => viewer.preferredLocalities.includes(l.value));
  const others = allLocalities.filter((l) => !viewer.preferredLocalities.includes(l.value));

  function apply(e: React.FormEvent) {
    e.preventDefault();
    if (budgetError) return;
    setFilters(draft);
    router.push(ROUTES.discover);
  }

  return (
    <form onSubmit={apply} noValidate className="mx-auto max-w-2xl pt-5 lg:pt-0" aria-labelledby="filters-title">
      <Link href={ROUTES.discover} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to discover
      </Link>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 id="filters-title" className="text-2xl font-extrabold text-ink sm:text-3xl">
          Filters
        </h1>
        <Badge variant={count ? "coral" : "sand"} aria-live="polite">
          {count ? `${count} active` : "No filters"}
        </Badge>
      </div>
      <p className="mt-1 text-sm text-ink-soft">Narrow down who you see. Compatibility is still calculated on everything you answered.</p>

      <div className="mt-6 space-y-5">
        <Section title="Location">
          <div className="flex items-start gap-3 rounded-2xl bg-sand/70 p-3.5 text-sm">
            <MapPin className="mt-0.5 size-4 shrink-0 text-coral-ink" aria-hidden="true" />
            <div>
              <p className="font-semibold text-ink">City: {cityLabel(viewer.city)}</p>
              <p className="mt-0.5 text-ink-soft">
                We use the city and neighbourhoods on your profile — no device location needed.{" "}
                {CITIES.filter((c) => !c.available)
                  .map((c) => c.label)
                  .join(", ")}{" "}
                are coming soon.{" "}
                <Link href={`${ROUTES.editProfile}#location`} className="font-semibold text-coral-ink underline-offset-2 hover:underline">
                  Change on profile
                </Link>
              </p>
            </div>
          </div>
          <Field id="filter-locality" label="Neighbourhood" hint="Show people who listed this neighbourhood.">
            <select
              {...fieldA11y("filter-locality", undefined, "Show people who listed this neighbourhood.")}
              value={draft.locality ?? ""}
              onChange={(e) => update("locality", e.target.value || null)}
              className="h-12 w-full rounded-xl border border-input bg-white px-4 text-base text-ink outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="">Any of my neighbourhoods</option>
              {mine.length ? (
                <optgroup label="My neighbourhoods">
                  {mine.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </optgroup>
              ) : null}
              <optgroup label="Other neighbourhoods">
                {others.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </optgroup>
            </select>
          </Field>
        </Section>

        <Section title="Budget" description="Show people whose monthly budget overlaps this range.">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="filter-min-budget" label="Minimum" error={budgetError ?? undefined}>
              <RupeeInput
                {...fieldA11y("filter-min-budget", budgetError ?? undefined)}
                placeholder="Any"
                value={draft.minBudget ?? undefined}
                onChange={(v) => update("minBudget", v ?? null)}
              />
            </Field>
            <Field id="filter-max-budget" label="Maximum">
              <RupeeInput
                {...fieldA11y("filter-max-budget")}
                placeholder="Any"
                value={draft.maxBudget ?? undefined}
                onChange={(v) => update("maxBudget", v ?? null)}
              />
            </Field>
          </div>
        </Section>

        <Section title="Lifestyle">
          <Field id="filter-sleep" label="Sleep schedule" as="group">
            <SegmentedControl
              name="filter-sleep"
              ariaLabel="Sleep schedule"
              value={draft.sleepTime ?? "any"}
              onChange={(v) => update("sleepTime", v === "any" ? null : v)}
              options={[{ value: "any" as const, label: "Any" }, ...SLEEP_BUCKET_OPTIONS.map(plain)]}
            />
          </Field>
          <Field id="filter-smoking" label="Smoking" as="group">
            <ChipSelect ariaLabel="Smoking" options={SMOKING_OPTIONS.map(plain)} value={draft.smokingHabit} onChange={(v) => update("smokingHabit", v as DiscoveryFilters["smokingHabit"])} />
          </Field>
          <Field id="filter-drinking" label="Drinking" as="group">
            <ChipSelect ariaLabel="Drinking" options={DRINKING_OPTIONS.map(plain)} value={draft.drinkingHabit} onChange={(v) => update("drinkingHabit", v as DiscoveryFilters["drinkingHabit"])} />
          </Field>
          <Field id="filter-work" label="Work routine" as="group">
            <ChipSelect ariaLabel="Work routine" options={WORK_MODE_OPTIONS.map(plain)} value={draft.workMode} onChange={(v) => update("workMode", v as DiscoveryFilters["workMode"])} />
          </Field>
          <Field id="filter-pets" label="Pets" as="group">
            <ChipSelect ariaLabel="Pets" options={PET_OPTIONS.map(plain)} value={draft.petPreference} onChange={(v) => update("petPreference", v as DiscoveryFilters["petPreference"])} />
          </Field>
          <p className="flex gap-2 text-xs text-ink-soft">
            <Info className="mt-px size-3.5 shrink-0" aria-hidden="true" />
            Cleaning and food filters aren&apos;t available yet. Both still count in every compatibility score.
          </p>
        </Section>

        <Section title="Compatibility">
          <Field id="filter-min-score" label="Minimum match" as="group">
            <SegmentedControl
              name="filter-min-score"
              ariaLabel="Minimum compatibility"
              value={String(draft.minCompatibility)}
              onChange={(v) => update("minCompatibility", Number(v))}
              options={MIN_COMPATIBILITY_STEPS.map((n) => ({ value: String(n), label: n === 0 ? "Any" : `${n}%+` }))}
            />
          </Field>
          <Field id="filter-sort" label="Sort by" as="group">
            <SegmentedControl
              name="filter-sort"
              ariaLabel="Sort by"
              value={draft.sortBy}
              onChange={(v) => update("sortBy", v)}
              options={SORT_OPTIONS.map((s) => ({ value: s, label: SORT_LABELS[s] }))}
            />
          </Field>
        </Section>
      </div>

      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 mt-6 flex gap-3 bg-gradient-to-t from-cream via-cream to-cream/0 px-4 pt-4 pb-3 lg:bottom-0 lg:mx-0 lg:px-0">
        <Button type="button" variant="outline" size="lg" className="flex-1 bg-white" onClick={() => setDraft(DEFAULT_FILTERS)} disabled={count === 0 && draft.sortBy === DEFAULT_FILTERS.sortBy}>
          Reset
        </Button>
        <Button type="submit" size="lg" className="flex-[2]" disabled={budgetError !== null}>
          Apply filters
        </Button>
      </div>
      <p className="pb-2 text-center text-xs text-ink-soft">Filters are remembered in this browser tab.</p>
    </form>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5 sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        {description ? <p className="mt-0.5 text-sm text-ink-soft">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
