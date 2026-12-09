"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CATEGORY_KEYS = void 0;
exports.directionalScore = directionalScore;
exports.attributeScore = attributeScore;
exports.budgetScore = budgetScore;
exports.hobbiesScore = hobbiesScore;
exports.categoryScore = categoryScore;
exports.scoreCompatibility = scoreCompatibility;
const matching_config_js_1 = require("./matching.config.js");
const hard_constraints_js_1 = require("./hard-constraints.js");
const similarity_js_1 = require("./similarity.js");
exports.CATEGORY_KEYS = Object.keys(matching_config_js_1.CATEGORY_WEIGHTS);
const round = (n) => Math.round(n);
/** How well `other`'s habit fits `owner` for one attribute (0–100), or null if unknown. */
function directionalScore(owner, other, key) {
    const theirs = (0, similarity_js_1.actualValue)(other, key);
    if (theirs === null || typeof theirs !== "string")
        return null;
    const pref = owner.preferences[key];
    if (pref) {
        const accepted = (0, similarity_js_1.acceptedValues)(pref.value);
        if (accepted.length) {
            const base = Math.max(...accepted.map((v) => (0, similarity_js_1.valueSimilarity)(key, v, theirs)));
            return base >= 100 ? 100 : matching_config_js_1.IMPORTANCE_SCALING[pref.importance](base);
        }
    }
    const mine = (0, similarity_js_1.actualValue)(owner, key);
    if (mine === null || typeof mine !== "string")
        return null;
    return (0, similarity_js_1.valueSimilarity)(key, mine, theirs);
}
/** Symmetric attribute score, or null when either user lacks the attribute. */
function attributeScore(a, b, key) {
    if ((0, similarity_js_1.actualValue)(a, key) === null || (0, similarity_js_1.actualValue)(b, key) === null)
        return null;
    const ab = directionalScore(a, b, key);
    const ba = directionalScore(b, a, key);
    if (ab === null || ba === null)
        return null;
    return (ab + ba) / 2;
}
/** Weighted mean of a category's attributes; missing attributes count as neutral. Null if all missing. */
function attributeCategoryScore(a, b, category) {
    const parts = Object.entries(matching_config_js_1.CATEGORY_ATTRIBUTES[category] ?? {});
    let sum = 0;
    let weight = 0;
    let known = 0;
    for (const [key, share] of parts) {
        const score = attributeScore(a, b, key);
        if (score !== null)
            known += 1;
        sum += (score ?? matching_config_js_1.MISSING_DATA_SCORE) * share;
        weight += share;
    }
    return known === 0 || weight === 0 ? null : sum / weight;
}
/** Overlap of the two budget ranges relative to the narrower one. 0 when they don't overlap. */
function budgetScore(a, b) {
    const overlap = (0, hard_constraints_js_1.budgetOverlap)(a, b);
    if (overlap === null)
        return null;
    if (overlap < 0)
        return 0;
    const widthA = a.profile.budgetMax - a.profile.budgetMin;
    const widthB = b.profile.budgetMax - b.profile.budgetMin;
    const narrower = Math.min(widthA, widthB);
    if (narrower <= 0)
        return 100; // a single-value budget inside the other range
    return Math.max(matching_config_js_1.BUDGET_MIN_OVERLAP_SCORE, Math.min(100, (100 * overlap) / narrower));
}
const normaliseHobby = (h) => h.trim().toLowerCase();
/** Shared interests as a share of the shorter list. Null when either list is empty. */
function hobbiesScore(a, b) {
    const ha = new Set((a.lifestyle?.hobbies ?? []).map(normaliseHobby).filter(Boolean));
    const hb = new Set((b.lifestyle?.hobbies ?? []).map(normaliseHobby).filter(Boolean));
    if (!ha.size || !hb.size)
        return null;
    let shared = 0;
    for (const h of ha)
        if (hb.has(h))
            shared += 1;
    return (100 * shared) / Math.min(ha.size, hb.size);
}
function categoryScore(a, b, category) {
    if (category === "budget")
        return budgetScore(a, b);
    if (category === "hobbies")
        return hobbiesScore(a, b);
    return attributeCategoryScore(a, b, category);
}
/* ------------------------------------------------------------------ */
/* Explanations                                                        */
/* ------------------------------------------------------------------ */
const STRENGTH_TEXT = {
    sleep: "Similar sleep schedules",
    cleaning: "Similar cleanliness standards",
    budget: "Your budgets line up well",
    smokingDrinking: "Compatible smoking and drinking habits",
    guestsParties: "Similar expectations about guests, parties and noise",
    workRoutine: "Compatible work routines",
    food: "Compatible food habits",
    pets: "On the same page about pets",
    hobbies: "You share interests",
};
const CONFLICT_TEXT = {
    sleep: "Different sleep schedules",
    cleaning: "Different cleaning habits",
    budget: "Your budgets only partly overlap",
    smokingDrinking: "Different smoking or drinking habits",
    guestsParties: "Different expectations about guests, parties or noise",
    workRoutine: "Different daily routines",
    food: "Different food habits",
    pets: "Different views on pets",
    hobbies: "Few shared interests",
};
/** Phrases for "You share similar … habits." */
const HABIT_PHRASE = {
    sleep: "sleeping",
    cleaning: "cleaning",
    smokingDrinking: "smoking & drinking",
    guestsParties: "social",
    workRoutine: "daily-routine",
    food: "food",
    pets: "pet",
};
/** Labels for the viewer's own preferences that the other person doesn't meet. */
const PREFERENCE_LABEL = {
    sleep_time: "bedtime",
    wakeup_time: "wake-up time",
    cleaning_frequency: "cleaning",
    smoking_habit: "smoking",
    drinking_habit: "drinking",
    work_mode: "work routine",
    guest_frequency: "guests",
    party_frequency: "parties",
    noise_preference: "noise level",
    pet_preference: "pets",
    privacy_preference: "privacy",
    food_preference: "food",
};
function joinPhrases(items) {
    if (items.length <= 1)
        return items[0] ?? "";
    return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}
function buildExplanation(score, strengths) {
    const habits = strengths.map((c) => HABIT_PHRASE[c]).filter((p) => Boolean(p)).slice(0, 2);
    const parts = [];
    if (habits.length)
        parts.push(`You share similar ${joinPhrases(habits)} habits.`);
    if (strengths.includes("budget"))
        parts.push("Your budgets line up well.");
    if (strengths.includes("hobbies"))
        parts.push("You also have interests in common.");
    if (parts.length)
        return parts.join(" ");
    return score >= 60
        ? "You're broadly compatible, with a few differences worth talking through."
        : "You have some lifestyle differences worth discussing before moving in.";
}
/* ------------------------------------------------------------------ */
/* Final score                                                         */
/* ------------------------------------------------------------------ */
/**
 * Compatibility of `viewer` with `other`. The score and breakdown are symmetric;
 * explanation wording is from the viewer's point of view and only ever mentions
 * the viewer's own preferences (never the other person's dealbreakers).
 */
function scoreCompatibility(viewer, other) {
    const breakdown = {};
    const missingCategories = [];
    let total = 0;
    for (const category of exports.CATEGORY_KEYS) {
        const raw = categoryScore(viewer, other, category);
        const score = raw === null ? null : round(raw);
        breakdown[category] = score;
        if (score === null)
            missingCategories.push(category);
        total += (raw ?? matching_config_js_1.MISSING_DATA_SCORE) * matching_config_js_1.CATEGORY_WEIGHTS[category];
    }
    const compatibilityScore = Math.max(0, Math.min(100, round(total / 100)));
    const ranked = exports.CATEGORY_KEYS.filter((c) => (breakdown[c] ?? 0) >= matching_config_js_1.STRENGTH_THRESHOLD).sort((x, y) => breakdown[y] - breakdown[x] || matching_config_js_1.CATEGORY_WEIGHTS[y] - matching_config_js_1.CATEGORY_WEIGHTS[x]);
    const topStrengths = ranked.slice(0, matching_config_js_1.MAX_STRENGTHS);
    const conflicts = exports.CATEGORY_KEYS.filter((c) => breakdown[c] !== null && breakdown[c] <= matching_config_js_1.CONFLICT_THRESHOLD)
        .sort((x, y) => matching_config_js_1.CATEGORY_WEIGHTS[y] - matching_config_js_1.CATEGORY_WEIGHTS[x])
        .map((c) => CONFLICT_TEXT[c]);
    for (const [key, label] of Object.entries(PREFERENCE_LABEL)) {
        const pref = viewer.preferences[key];
        if (!pref || pref.importance === "flexible")
            continue;
        const fit = directionalScore(viewer, other, key);
        if (fit !== null && fit < 100)
            conflicts.push(`Doesn't fully match your ${label} preference`);
    }
    return {
        compatibilityScore,
        breakdown,
        strengths: topStrengths.map((c) => STRENGTH_TEXT[c]),
        potentialConflicts: [...new Set(conflicts)],
        explanation: buildExplanation(compatibilityScore, topStrengths),
        missingCategories,
    };
}
