/**
 * Every matching tunable lives here. Change values here only; scoring.ts and
 * hard-constraints.ts contain no magic numbers. See docs/MATCHING.md.
 */
import type { ImportanceLevel, PreferenceKey } from "../../constants/lifestyle.js";
import type { CategoryKey } from "./matching.types.js";

/** Category weights (percent). Must sum to 100 (asserted below). */
export const CATEGORY_WEIGHTS: Record<CategoryKey, number> = {
  sleep: 20,
  cleaning: 15,
  budget: 15,
  smokingDrinking: 15,
  guestsParties: 10,
  workRoutine: 10,
  food: 5,
  pets: 5,
  hobbies: 5,
};

/** Attribute keys that make up each attribute-based category, with their share of the category. */
export const CATEGORY_ATTRIBUTES: Partial<Record<CategoryKey, Partial<Record<PreferenceKey, number>>>> = {
  sleep: { sleep_time: 0.5, wakeup_time: 0.5 },
  cleaning: { cleaning_frequency: 1 },
  smokingDrinking: { smoking_habit: 0.6, drinking_habit: 0.4 },
  guestsParties: { guest_frequency: 0.25, party_frequency: 0.25, noise_preference: 0.25, privacy_preference: 0.25 },
  workRoutine: { work_mode: 1 },
  food: { food_preference: 1 },
  pets: { pet_preference: 1 },
};

/** Score given to a category (or sub-attribute) with missing data. Neutral — never "compatible". */
export const MISSING_DATA_SCORE = 50;

/** Time-of-day difference (minutes) → score. First matching row wins. */
export const TIME_DIFF_SCORES: ReadonlyArray<readonly [maxMinutes: number, score: number]> = [
  [0, 100],
  [60, 85],
  [120, 65],
  [180, 40],
  [Infinity, 20],
];

/**
 * How a mismatch against someone's stated preference is scaled by its importance.
 * base = closeness of the other person's habit to the nearest acceptable value (0–100).
 */
export const IMPORTANCE_SCALING: Record<ImportanceLevel, (base: number) => number> = {
  flexible: (base) => 100 - (100 - base) * 0.5,
  important: (base) => base,
  very_important: (base) => base * 0.6,
};

/** Ordinal scales: score by number of steps apart (index 0 = same value). */
export const ORDINAL_SCALES = {
  cleaning_frequency: { order: ["daily", "every_few_days", "weekly", "rarely"], steps: [100, 75, 40, 40] },
  drinking_habit: { order: ["never", "occasionally", "socially", "regularly"], steps: [100, 70, 40, 15] },
  guest_frequency: { order: ["never", "rarely", "occasionally", "often"], steps: [100, 70, 40, 15] },
  party_frequency: { order: ["never", "rarely", "occasionally", "often"], steps: [100, 70, 40, 15] },
  noise_preference: { order: ["quiet", "moderate", "lively"], steps: [100, 60, 20] },
  privacy_preference: { order: ["very_private", "balanced", "social"], steps: [100, 70, 35] },
} as const satisfies Partial<Record<PreferenceKey, { order: readonly string[]; steps: readonly number[] }>>;

/**
 * Symmetric similarity matrices (unlisted pairs of equal values = 100).
 * Smoking treats `outside_only` separately from indoor smoking (occasionally/regularly).
 */
export const SIMILARITY_MATRICES = {
  smoking_habit: {
    "never|outside_only": 70,
    "never|occasionally": 30,
    "never|regularly": 10,
    "outside_only|occasionally": 60,
    "outside_only|regularly": 40,
    "occasionally|regularly": 70,
  },
  work_mode: {
    "office|hybrid": 85,
    "office|remote": 70,
    "office|night_shift": 40,
    "office|student": 85,
    "office|irregular": 60,
    "hybrid|remote": 85,
    "hybrid|night_shift": 40,
    "hybrid|student": 85,
    "hybrid|irregular": 65,
    "remote|night_shift": 40,
    "remote|student": 75,
    "remote|irregular": 70,
    "night_shift|student": 40,
    "night_shift|irregular": 60,
    "student|irregular": 65,
  },
  food_preference: {
    "vegetarian|eggetarian": 85,
    "vegetarian|non_vegetarian": 40,
    "vegetarian|vegan": 85,
    "vegetarian|jain": 85,
    "vegetarian|no_preference": 90,
    "eggetarian|non_vegetarian": 60,
    "eggetarian|vegan": 70,
    "eggetarian|jain": 70,
    "eggetarian|no_preference": 90,
    "non_vegetarian|vegan": 30,
    "non_vegetarian|jain": 30,
    "non_vegetarian|no_preference": 90,
    "vegan|jain": 75,
    "vegan|no_preference": 90,
    "jain|no_preference": 90,
  },
  pet_preference: {
    "have_pets|love_pets": 100,
    "have_pets|ok_with_pets": 85,
    "have_pets|no_pets": 15,
    "have_pets|allergic": 0,
    "love_pets|ok_with_pets": 90,
    "love_pets|no_pets": 50,
    "love_pets|allergic": 40,
    "ok_with_pets|no_pets": 75,
    "ok_with_pets|allergic": 70,
    "no_pets|allergic": 100,
  },
} as const satisfies Partial<Record<PreferenceKey, Record<string, number>>>;

/** Budget: minimum score when ranges overlap at all (no overlap is a hard fail). */
export const BUDGET_MIN_OVERLAP_SCORE = 40;

/** Non-negotiable time preferences tolerate this much difference (minutes). */
export const NON_NEGOTIABLE_TIME_TOLERANCE_MINUTES = 60;

/** Thresholds for explanations. */
export const STRENGTH_THRESHOLD = 85;
export const CONFLICT_THRESHOLD = 50;
export const MAX_STRENGTHS = 3;

const total = Object.values(CATEGORY_WEIGHTS).reduce((sum, w) => sum + w, 0);
if (total !== 100) {
  throw new Error(`CATEGORY_WEIGHTS must sum to 100 (got ${total})`);
}
