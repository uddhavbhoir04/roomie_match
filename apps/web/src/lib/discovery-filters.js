/**
 * Discovery filters → `GET /v1/discovery` query parameters.
 * Only filters the API supports are modelled (see apps/api/README.md → GET /v1/discovery).
 * City is not sent: location is mandatory server-side and always the viewer's own city.
 */
export const SLEEP_BUCKETS = ["early", "regular", "late"];
export const SORT_OPTIONS = ["compatibility", "newest", "moveInDate"];
export const MIN_COMPATIBILITY_STEPS = [0, 50, 60, 70, 80, 90];
export const DEFAULT_FILTERS = {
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
export const SLEEP_BUCKET_OPTIONS = [
    { value: "early", label: "Early sleeper", description: "Asleep 8–11 PM" },
    { value: "regular", label: "Around midnight", description: "Asleep 11 PM–1 AM" },
    { value: "late", label: "Night owl", description: "Asleep after 1 AM" },
];
export const SORT_LABELS = {
    compatibility: "Best match",
    newest: "Newest members",
    moveInDate: "Earliest move-in",
};
/** Number of filters that narrow results (sort order is not a filter). */
export function activeFilterCount(f) {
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
export function toDiscoveryQuery(f, page = 1, limit = 20) {
    const q = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (f.locality)
        q.set("locality", f.locality);
    if (f.minBudget !== null)
        q.set("minBudget", String(f.minBudget));
    if (f.maxBudget !== null)
        q.set("maxBudget", String(f.maxBudget));
    if (f.minCompatibility > 0)
        q.set("minCompatibility", String(f.minCompatibility));
    if (f.sleepTime)
        q.set("sleepTime", f.sleepTime);
    for (const key of ["smokingHabit", "drinkingHabit", "workMode", "petPreference"]) {
        if (f[key].length)
            q.set(key, f[key].join(","));
    }
    if (f.sortBy !== "compatibility")
        q.set("sortBy", f.sortBy);
    return q.toString();
}
/** A stable key for "which deck is this" — the deck is refetched when filters change. */
export const filtersKey = (f) => toDiscoveryQuery(f, 1, 1);
/** Client-side check mirroring the API's 422 rule, so the form can explain it before submitting. */
export function budgetFilterError(f) {
    if (f.minBudget !== null && f.maxBudget !== null && f.minBudget > f.maxBudget) {
        return "Minimum budget can't be more than the maximum.";
    }
    return null;
}
