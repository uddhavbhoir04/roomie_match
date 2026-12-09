"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MOVE_IN_CONFIG = exports.LOCATION_CONFIG = exports.MAX_STRENGTHS = exports.CONFLICT_THRESHOLD = exports.STRENGTH_THRESHOLD = exports.NON_NEGOTIABLE_TIME_TOLERANCE_MINUTES = exports.BUDGET_MIN_OVERLAP_SCORE = exports.SIMILARITY_MATRICES = exports.ORDINAL_SCALES = exports.IMPORTANCE_SCALING = exports.TIME_DIFF_SCORES = exports.MISSING_DATA_SCORE = exports.CATEGORY_ATTRIBUTES = exports.CATEGORY_WEIGHTS = void 0;
/** Category weights (percent). Must sum to 100 (asserted below). */
exports.CATEGORY_WEIGHTS = {
    sleep: 15,
    cleaning: 12,
    budget: 15,
    location: 12,
    smokingDrinking: 12,
    guestsParties: 8,
    workRoutine: 8,
    moveIn: 7,
    food: 4,
    pets: 3,
    privacy: 3,
    hobbies: 1,
};
/** Attribute keys that make up each attribute-based category, with their share of the category. */
exports.CATEGORY_ATTRIBUTES = {
    sleep: { sleep_time: 0.5, wakeup_time: 0.5 },
    cleaning: { cleaning_frequency: 1 },
    smokingDrinking: { smoking_habit: 0.6, drinking_habit: 0.4 },
    guestsParties: { guest_frequency: 0.35, party_frequency: 0.35, noise_preference: 0.3 },
    workRoutine: { work_mode: 1 },
    food: { food_preference: 1 },
    pets: { pet_preference: 1 },
    privacy: { privacy_preference: 1 },
};
/** Score given to a category (or sub-attribute) with missing data. Neutral — never "compatible". */
exports.MISSING_DATA_SCORE = 50;
/** Time-of-day difference (minutes) → score. First matching row wins. */
exports.TIME_DIFF_SCORES = [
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
exports.IMPORTANCE_SCALING = {
    flexible: (base) => 100 - (100 - base) * 0.5,
    important: (base) => base,
    very_important: (base) => base * 0.6,
};
/** Ordinal scales: score by number of steps apart (index 0 = same value). */
exports.ORDINAL_SCALES = {
    cleaning_frequency: { order: ["daily", "every_few_days", "weekly", "rarely"], steps: [100, 75, 40, 40] },
    drinking_habit: { order: ["never", "occasionally", "socially", "regularly"], steps: [100, 70, 40, 15] },
    guest_frequency: { order: ["never", "rarely", "occasionally", "often"], steps: [100, 70, 40, 15] },
    party_frequency: { order: ["never", "rarely", "occasionally", "often"], steps: [100, 70, 40, 15] },
    noise_preference: { order: ["quiet", "moderate", "lively"], steps: [100, 60, 20] },
    privacy_preference: { order: ["very_private", "balanced", "social"], steps: [100, 70, 35] },
};
/**
 * Symmetric similarity matrices (unlisted pairs of equal values = 100).
 * Smoking treats `outside_only` separately from indoor smoking (occasionally/regularly).
 */
exports.SIMILARITY_MATRICES = {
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
};
/** Budget: minimum score when ranges overlap at all (no overlap is a hard fail). */
exports.BUDGET_MIN_OVERLAP_SCORE = 40;
/** Non-negotiable time preferences tolerate this much difference (minutes). */
exports.NON_NEGOTIABLE_TIME_TOLERANCE_MINUTES = 60;
/** Location compatibility thresholds (no paid geocoding required). */
exports.LOCATION_CONFIG = {
    maxPreferredDistanceKm: 15,
    sameCityNoLocalityScore: 45,
    nearbyBaseScore: 80,
};
/** Move-in date tolerance tiers (days apart → score). */
exports.MOVE_IN_CONFIG = {
    tolerances: [
        [7, 100],
        [15, 90],
        [30, 75],
        [60, 50],
        [Infinity, 25],
    ],
};
/** Thresholds for explanations. */
exports.STRENGTH_THRESHOLD = 85;
exports.CONFLICT_THRESHOLD = 50;
exports.MAX_STRENGTHS = 3;
const total = Object.values(exports.CATEGORY_WEIGHTS).reduce((sum, w) => sum + w, 0);
if (total !== 100) {
    throw new Error(`CATEGORY_WEIGHTS must sum to 100 (got ${total})`);
}
