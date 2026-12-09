"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/** Unit tests for the pure matching engine (no HTTP, no DB queries). */
const vitest_1 = require("vitest");
const matching_config_js_1 = require("../src/modules/matching/matching.config.js");
const hard_constraints_js_1 = require("../src/modules/matching/hard-constraints.js");
const scoring_js_1 = require("../src/modules/matching/scoring.js");
const similarity_js_1 = require("../src/modules/matching/similarity.js");
let nextId = 1;
function subject(o = {}) {
    const id = nextId++;
    return {
        userId: id,
        publicId: `00000000-0000-4000-8000-${String(id).padStart(12, "0")}`,
        fullName: "Test Person",
        createdAt: new Date(),
        profile: {
            profileImage: null,
            age: 27,
            gender: "male",
            occupation: "Engineer",
            companyName: null,
            bio: null,
            foodPreference: "vegetarian",
            roomRequirement: "looking_for_room",
            moveInDate: "2027-01-01",
            budgetMin: 15000,
            budgetMax: 20000,
            completion: 100,
            ...o.profile,
        },
        city: o.city === undefined ? "mumbai" : o.city,
        localities: o.localities ?? ["powai", "andheri"],
        lifestyle: o.lifestyle === null
            ? null
            : {
                sleepTime: "23:00",
                wakeUpTime: "07:00",
                cleaningFrequency: "daily",
                smokingHabit: "never",
                drinkingHabit: "occasionally",
                workMode: "hybrid",
                guestFrequency: "occasionally",
                partyFrequency: "rarely",
                noisePreference: "quiet",
                petPreference: "love_pets",
                privacyPreference: "balanced",
                temperaturePreference: "moderate",
                hobbies: ["reading", "cooking"],
                ...o.lifestyle,
            },
        preferences: o.preferences ?? {},
    };
}
(0, vitest_1.describe)("configuration", () => {
    (0, vitest_1.it)("category weights sum to 100", () => {
        (0, vitest_1.expect)(Object.values(matching_config_js_1.CATEGORY_WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100);
    });
});
(0, vitest_1.describe)("sleep", () => {
    (0, vitest_1.it)("handles differences across midnight", () => {
        (0, vitest_1.expect)((0, similarity_js_1.timeDiffMinutes)("23:30", "00:30")).toBe(60);
        (0, vitest_1.expect)((0, similarity_js_1.timeDiffMinutes)("22:00", "02:00")).toBe(240);
    });
    vitest_1.it.each([
        ["23:00", "23:00", 100],
        ["23:00", "00:00", 85],
        ["23:00", "01:00", 65],
        ["23:00", "02:00", 40],
        ["23:00", "03:00", 20],
    ])("%s vs %s → %i", (a, b, expected) => {
        (0, vitest_1.expect)((0, similarity_js_1.timeScore)(a, b)).toBe(expected);
    });
    (0, vitest_1.it)("averages bedtime and wake-up time", () => {
        const a = subject();
        const b = subject({ lifestyle: { sleepTime: "00:00", wakeUpTime: "07:00" } });
        (0, vitest_1.expect)((0, scoring_js_1.categoryScore)(a, b, "sleep")).toBe((85 + 100) / 2);
    });
});
(0, vitest_1.describe)("cleaning", () => {
    (0, vitest_1.it)("same 100, adjacent 75, otherwise 40", () => {
        (0, vitest_1.expect)((0, similarity_js_1.valueSimilarity)("cleaning_frequency", "daily", "daily")).toBe(100);
        (0, vitest_1.expect)((0, similarity_js_1.valueSimilarity)("cleaning_frequency", "daily", "every_few_days")).toBe(75);
        (0, vitest_1.expect)((0, similarity_js_1.valueSimilarity)("cleaning_frequency", "daily", "weekly")).toBe(40);
        (0, vitest_1.expect)((0, similarity_js_1.valueSimilarity)("cleaning_frequency", "daily", "rarely")).toBe(40);
    });
});
(0, vitest_1.describe)("budget", () => {
    (0, vitest_1.it)("scores overlap relative to the narrower range", () => {
        const a = subject({ profile: { budgetMin: 15000, budgetMax: 20000 } });
        (0, vitest_1.expect)((0, scoring_js_1.budgetScore)(a, subject({ profile: { budgetMin: 15000, budgetMax: 20000 } }))).toBe(100);
        (0, vitest_1.expect)((0, scoring_js_1.budgetScore)(a, subject({ profile: { budgetMin: 17500, budgetMax: 30000 } }))).toBe(50);
        // Small overlap is floored at 40.
        (0, vitest_1.expect)((0, scoring_js_1.budgetScore)(a, subject({ profile: { budgetMin: 19500, budgetMax: 30000 } }))).toBe(40);
    });
    (0, vitest_1.it)("no overlap scores 0 and is a hard fail", () => {
        const a = subject({ profile: { budgetMin: 15000, budgetMax: 20000 } });
        const b = subject({ profile: { budgetMin: 25000, budgetMax: 30000 } });
        (0, vitest_1.expect)((0, scoring_js_1.budgetScore)(a, b)).toBe(0);
        (0, vitest_1.expect)((0, hard_constraints_js_1.hardConstraintViolations)(a, b)).toContain("budget_no_overlap");
    });
});
(0, vitest_1.describe)("smoking", () => {
    (0, vitest_1.it)("treats outside-only separately from indoor smoking", () => {
        (0, vitest_1.expect)((0, similarity_js_1.valueSimilarity)("smoking_habit", "never", "outside_only")).toBeGreaterThan((0, similarity_js_1.valueSimilarity)("smoking_habit", "never", "occasionally"));
        (0, vitest_1.expect)((0, similarity_js_1.valueSimilarity)("smoking_habit", "never", "regularly")).toBe(10);
    });
});
(0, vitest_1.describe)("hobbies", () => {
    (0, vitest_1.it)("is a share of the shorter list, case-insensitive", () => {
        const a = subject({ lifestyle: { hobbies: ["Reading", "cooking", "yoga", "chess"] } });
        const b = subject({ lifestyle: { hobbies: ["reading", "gaming"] } });
        (0, vitest_1.expect)((0, scoring_js_1.hobbiesScore)(a, b)).toBe(50);
    });
    (0, vitest_1.it)("is not applicable when either list is empty", () => {
        (0, vitest_1.expect)((0, scoring_js_1.hobbiesScore)(subject(), subject({ lifestyle: { hobbies: [] } }))).toBeNull();
    });
});
(0, vitest_1.describe)("preferences vs habits", () => {
    (0, vitest_1.it)("compares A's preference with B's actual habit, not with A's own habit", () => {
        // A smokes outside but wants a non-smoker; B never smokes → perfect for A.
        const a = subject({
            lifestyle: { smokingHabit: "outside_only" },
            preferences: { smoking_habit: { value: "never", importance: "important", nonNegotiable: false } },
        });
        const b = subject({ lifestyle: { smokingHabit: "never" } });
        (0, vitest_1.expect)((0, scoring_js_1.directionalScore)(a, b, "smoking_habit")).toBe(100);
        // Without the preference A would be compared on habit similarity (70).
        (0, vitest_1.expect)((0, scoring_js_1.directionalScore)({ ...a, preferences: {} }, b, "smoking_habit")).toBe(70);
    });
    (0, vitest_1.it)("scales mismatches by importance", () => {
        const b = subject({ lifestyle: { cleaningFrequency: "weekly" } }); // daily vs weekly base = 40
        const withImportance = (importance) => subject({ preferences: { cleaning_frequency: { value: "daily", importance, nonNegotiable: false } } });
        (0, vitest_1.expect)((0, scoring_js_1.directionalScore)(withImportance("flexible"), b, "cleaning_frequency")).toBe(70);
        (0, vitest_1.expect)((0, scoring_js_1.directionalScore)(withImportance("important"), b, "cleaning_frequency")).toBe(40);
        (0, vitest_1.expect)((0, scoring_js_1.directionalScore)(withImportance("very_important"), b, "cleaning_frequency")).toBe(24);
    });
    (0, vitest_1.it)("accepts any value in a list of acceptable values", () => {
        const a = subject({
            preferences: { cleaning_frequency: { value: ["daily", "every_few_days"], importance: "important", nonNegotiable: false } },
        });
        (0, vitest_1.expect)((0, scoring_js_1.directionalScore)(a, subject({ lifestyle: { cleaningFrequency: "every_few_days" } }), "cleaning_frequency")).toBe(100);
    });
    (0, vitest_1.it)("evaluates both directions, so the score is symmetric", () => {
        const a = subject({ preferences: { drinking_habit: { value: "never", importance: "very_important", nonNegotiable: false } } });
        const b = subject({ lifestyle: { drinkingHabit: "socially", sleepTime: "01:00" } });
        (0, vitest_1.expect)((0, scoring_js_1.attributeScore)(a, b, "drinking_habit")).toBe((0, scoring_js_1.attributeScore)(b, a, "drinking_habit"));
        (0, vitest_1.expect)((0, scoring_js_1.scoreCompatibility)(a, b).compatibilityScore).toBe((0, scoring_js_1.scoreCompatibility)(b, a).compatibilityScore);
        (0, vitest_1.expect)((0, scoring_js_1.scoreCompatibility)(a, b).breakdown).toEqual((0, scoring_js_1.scoreCompatibility)(b, a).breakdown);
    });
});
(0, vitest_1.describe)("final score", () => {
    (0, vitest_1.it)("identical lifestyles score 100", () => {
        const r = (0, scoring_js_1.scoreCompatibility)(subject(), subject());
        (0, vitest_1.expect)(r.compatibilityScore).toBe(100);
        (0, vitest_1.expect)(r.missingCategories).toEqual([]);
        (0, vitest_1.expect)(r.potentialConflicts).toEqual([]);
        (0, vitest_1.expect)(r.explanation).toMatch(/^You share similar sleeping and cleaning habits\./);
    });
    (0, vitest_1.it)("returns every category in the breakdown", () => {
        (0, vitest_1.expect)(Object.keys((0, scoring_js_1.scoreCompatibility)(subject(), subject()).breakdown).sort()).toEqual(["budget", "cleaning", "food", "guestsParties", "hobbies", "pets", "sleep", "smokingDrinking", "workRoutine"].sort());
    });
    (0, vitest_1.it)("counts missing data as neutral 50, never as compatible", () => {
        const a = subject({ lifestyle: { hobbies: [] } });
        const r = (0, scoring_js_1.scoreCompatibility)(a, subject());
        (0, vitest_1.expect)(r.breakdown.hobbies).toBeNull();
        (0, vitest_1.expect)(r.missingCategories).toEqual(["hobbies"]);
        // 95 points at 100% + 5 points at neutral 50 → 97.5 → 98, not 100.
        (0, vitest_1.expect)(r.compatibilityScore).toBe(98);
    });
    (0, vitest_1.it)("a missing questionnaire doesn't inflate the score", () => {
        const r = (0, scoring_js_1.scoreCompatibility)(subject({ lifestyle: null }), subject());
        // Only budget (15) and food (5) are known; 80 points are neutral → (15*100 + 5*100 + 80*50) / 100 = 60.
        (0, vitest_1.expect)(r.compatibilityScore).toBe(60);
        (0, vitest_1.expect)(r.missingCategories).toHaveLength(7);
    });
    (0, vitest_1.it)("lists conflicts for weak categories and the viewer's unmet important preferences", () => {
        const viewer = subject({ preferences: { smoking_habit: { value: "never", importance: "very_important", nonNegotiable: false } } });
        const other = subject({ lifestyle: { smokingHabit: "regularly", sleepTime: "03:00", wakeUpTime: "11:00" } });
        const r = (0, scoring_js_1.scoreCompatibility)(viewer, other);
        (0, vitest_1.expect)(r.potentialConflicts).toContain("Different sleep schedules");
        (0, vitest_1.expect)(r.potentialConflicts).toContain("Doesn't fully match your smoking preference");
        // The other user's preferences are never described to the viewer.
        (0, vitest_1.expect)((0, scoring_js_1.scoreCompatibility)(other, viewer).potentialConflicts).not.toContain("Doesn't fully match your smoking preference");
    });
    (0, vitest_1.it)("score stays within 0–100", () => {
        const a = subject({ lifestyle: { sleepTime: "21:00", wakeUpTime: "05:00", cleaningFrequency: "daily", smokingHabit: "never", drinkingHabit: "never", guestFrequency: "never", partyFrequency: "never", noisePreference: "quiet", privacyPreference: "very_private", workMode: "office", petPreference: "no_pets", hobbies: ["a"] }, profile: { foodPreference: "jain" } });
        const b = subject({ lifestyle: { sleepTime: "04:00", wakeUpTime: "13:00", cleaningFrequency: "rarely", smokingHabit: "regularly", drinkingHabit: "regularly", guestFrequency: "often", partyFrequency: "often", noisePreference: "lively", privacyPreference: "social", workMode: "night_shift", petPreference: "have_pets", hobbies: ["b"] }, profile: { foodPreference: "non_vegetarian" } });
        const r = (0, scoring_js_1.scoreCompatibility)(a, b);
        (0, vitest_1.expect)(r.compatibilityScore).toBeGreaterThanOrEqual(0);
        (0, vitest_1.expect)(r.compatibilityScore).toBeLessThan(40);
        (0, vitest_1.expect)(r.strengths).toEqual(["Your budgets line up well"]);
    });
});
(0, vitest_1.describe)("hard constraints", () => {
    (0, vitest_1.it)("the spec example: A non-negotiably wants a non-smoker, B smokes regularly → excluded both ways", () => {
        const a = subject({ preferences: { smoking_habit: { value: "never", importance: "very_important", nonNegotiable: true } } });
        const b = subject({ lifestyle: { smokingHabit: "regularly" } });
        (0, vitest_1.expect)((0, hard_constraints_js_1.hardConstraintViolations)(a, b)).toEqual(["non_negotiable:smoking_habit"]);
        (0, vitest_1.expect)((0, hard_constraints_js_1.hardConstraintViolations)(b, a)).toEqual(["non_negotiable:smoking_habit"]);
    });
    (0, vitest_1.it)("the same preference without non-negotiable only lowers the score", () => {
        const a = subject({ preferences: { smoking_habit: { value: "never", importance: "very_important", nonNegotiable: false } } });
        (0, vitest_1.expect)((0, hard_constraints_js_1.hardConstraintViolations)(a, subject({ lifestyle: { smokingHabit: "regularly" } }))).toEqual([]);
    });
    (0, vitest_1.it)("outside-only smoking can satisfy a non-negotiable that allows it", () => {
        const a = subject({ preferences: { smoking_habit: { value: ["never", "outside_only"], importance: "important", nonNegotiable: true } } });
        (0, vitest_1.expect)((0, hard_constraints_js_1.hardConstraintViolations)(a, subject({ lifestyle: { smokingHabit: "outside_only" } }))).toEqual([]);
        (0, vitest_1.expect)((0, hard_constraints_js_1.hardConstraintViolations)(a, subject({ lifestyle: { smokingHabit: "occasionally" } }))).toEqual([
            "non_negotiable:smoking_habit",
        ]);
    });
    (0, vitest_1.it)("someone allergic is never paired with someone who has pets", () => {
        const a = subject({ lifestyle: { petPreference: "allergic" } });
        const b = subject({ lifestyle: { petPreference: "have_pets" } });
        (0, vitest_1.expect)((0, hard_constraints_js_1.hardConstraintViolations)(a, b)).toContain("pet_allergy");
        (0, vitest_1.expect)((0, hard_constraints_js_1.hardConstraintViolations)(b, a)).toContain("pet_allergy");
    });
    (0, vitest_1.it)("enforces non-negotiable roommate gender and age range", () => {
        const a = subject({
            preferences: {
                roommate_gender: { value: "female", importance: "very_important", nonNegotiable: true },
                roommate_age_range: { value: { min: 22, max: 30 }, importance: "important", nonNegotiable: true },
            },
        });
        (0, vitest_1.expect)((0, hard_constraints_js_1.hardConstraintViolations)(a, subject({ profile: { gender: "female", age: 25 } }))).toEqual([]);
        (0, vitest_1.expect)((0, hard_constraints_js_1.hardConstraintViolations)(a, subject({ profile: { gender: "male", age: 25 } }))).toEqual([
            "non_negotiable:roommate_gender",
        ]);
        (0, vitest_1.expect)((0, hard_constraints_js_1.hardConstraintViolations)(a, subject({ profile: { gender: "female", age: 35 } }))).toEqual([
            "non_negotiable:roommate_age_range",
        ]);
    });
    (0, vitest_1.it)("missing data on a non-negotiable key excludes the pair", () => {
        const a = subject({ preferences: { smoking_habit: { value: "never", importance: "important", nonNegotiable: true } } });
        (0, vitest_1.expect)((0, hard_constraints_js_1.hardConstraintViolations)(a, subject({ lifestyle: null }))).toContain("missing:smoking_habit");
    });
    (0, vitest_1.it)("non-negotiable times allow ±60 minutes", () => {
        const a = subject({ preferences: { sleep_time: { value: "23:00", importance: "important", nonNegotiable: true } } });
        (0, vitest_1.expect)((0, hard_constraints_js_1.hardConstraintViolations)(a, subject({ lifestyle: { sleepTime: "00:00" } }))).toEqual([]);
        (0, vitest_1.expect)((0, hard_constraints_js_1.hardConstraintViolations)(a, subject({ lifestyle: { sleepTime: "00:30" } }))).toEqual(["non_negotiable:sleep_time"]);
    });
    (0, vitest_1.it)("requires the same city and a shared locality", () => {
        const a = subject({ localities: ["powai"] });
        (0, vitest_1.expect)((0, hard_constraints_js_1.hardConstraintViolations)(a, subject({ localities: ["bandra"] }))).toEqual(["no_shared_locality"]);
        (0, vitest_1.expect)((0, hard_constraints_js_1.hardConstraintViolations)(a, subject({ city: "pune", localities: ["powai"] }))).toEqual(["different_city"]);
    });
});
