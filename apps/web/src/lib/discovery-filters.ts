import type { DRINKING_HABITS, PET_PREFERENCES, SMOKING_HABITS, WORK_MODES } from "@/constants/enums";

/**
 * Discovery filters → `GET /v1/discovery` query parameters.
 * Only filters the API supports are modelled (see apps/api/README.md → GET /v1/discovery).
 * City is not sent: location is mandatory server-side and always the viewer's own city.
 */

export const SLEEP_BUCKETS = ["early", "regular", "late"] as const;
export const SORT_OPTIONS = ["compatibility", "newest", "moveInDate"] as const;
export const MIN_COMPATIBILITY_STEPS = [0, 50, 60, 70, 80, 90] as const;

export type SleepBucket = (typeof SLEEP_BUCKETS)[number];
export type SortBy = (typeof SORT_OPTIONS)[number];

export interface DiscoveryFilters {
  locality: string | null;
  minBudget: number | null;
  maxBudget: number | null;
  /** 0 = any. */
  minCompatibility: number;
  sleepTime: SleepBucket | null;
  smokingHabit: (typeof SMOKING_HABITS)[number][];
  drinkingHabit: (typeof DRINKING_HABITS)[number][];
  workMode: (typeof WORK_MODES)[number][];
  petPreference: (typeof PET_PREFERENCES)[number][];
  sortBy: SortBy;
}

export const DEFAULT_FILTERS: DiscoveryFilters = {
  locality: null,
  minBudget: null,
  maxBudget: null,
  minCompatibility: 0,
  sleepTime: null,
  smokingHabit: [],
  drinkingHabit: [],
  workMode: [],
  petPreference: [],
  sortBy: "compatibility",
};

export const SLEEP_BUCKET_OPTIONS: { value: SleepBucket; label: string; description: string }[] = [
  { value: "early", label: "Early sleeper", description: "Asleep 8–11 PM" },
  { value: "regular", label: "Around midnight", description: "Asleep 11 PM–1 AM" },
  { value: "late", label: "Night owl", description: "Asleep after 1 AM" },
];

export const SORT_LABELS: Record<SortBy, string> = {
  compatibility: "Best match",
  newest: "Newest members",
  moveInDate: "Earliest move-in",
};

/** Number of filters that narrow results (sort order is not a filter). */
export function activeFilterCount(f: DiscoveryFilters): number {
  return [
    f.locality !== null,
    f.minBudget !== null || f.maxBudget !== null,
    f.minCompatibility > 0,
    f.sleepTime !== null,
    f.smokingHabit.length > 0,
    f.drinkingHabit.length > 0,
    f.workMode.length > 0,
    f.petPreference.length > 0,
  ].filter(Boolean).length;
}

/** Builds the discovery query string. Empty filters are omitted so the API applies its defaults. */
export function toDiscoveryQuery(f: DiscoveryFilters, page = 1, limit = 20): string {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (f.locality) q.set("locality", f.locality);
  if (f.minBudget !== null) q.set("minBudget", String(f.minBudget));
  if (f.maxBudget !== null) q.set("maxBudget", String(f.maxBudget));
  if (f.minCompatibility > 0) q.set("minCompatibility", String(f.minCompatibility));
  if (f.sleepTime) q.set("sleepTime", f.sleepTime);
  for (const key of ["smokingHabit", "drinkingHabit", "workMode", "petPreference"] as const) {
    if (f[key].length) q.set(key, f[key].join(","));
  }
  if (f.sortBy !== "compatibility") q.set("sortBy", f.sortBy);
  return q.toString();
}

/** A stable key for "which deck is this" — the deck is refetched when filters change. */
export const filtersKey = (f: DiscoveryFilters) => toDiscoveryQuery(f, 1, 1);

/** Client-side check mirroring the API's 422 rule, so the form can explain it before submitting. */
export function budgetFilterError(f: Pick<DiscoveryFilters, "minBudget" | "maxBudget">): string | null {
  if (f.minBudget !== null && f.maxBudget !== null && f.minBudget > f.maxBudget) {
    return "Minimum budget can't be more than the maximum.";
  }
  return null;
}
