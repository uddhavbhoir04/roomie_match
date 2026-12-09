"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CATEGORY_KEYS = void 0;
exports.directionalScore = directionalScore;
exports.attributeScore = attributeScore;
exports.budgetScore = budgetScore;
exports.budgetCompatibility = budgetCompatibility;
exports.locationCompatibility = locationCompatibility;
exports.locationScore = locationScore;
exports.moveInCompatibility = moveInCompatibility;
exports.moveInScore = moveInScore;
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
function budgetCompatibility(a, b) {
    const { budgetMin: aMin, budgetMax: aMax, roomRequirement: reqA } = a.profile;
    const { budgetMin: bMin, budgetMax: bMax, roomRequirement: reqB } = b.profile;
    if (aMin == null || aMax == null || bMin == null || bMax == null) {
        return { score: null, overlapMin: null, overlapMax: null, overlapAmount: null, comparable: true };
    }
    const comparable = !((reqA === "entire_flat" && reqB === "looking_for_room") || (reqB === "entire_flat" && reqA === "looking_for_room"));
    const overlapMin = Math.max(aMin, bMin);
    const overlapMax = Math.min(aMax, bMax);
    const overlapAmount = overlapMax - overlapMin;
    if (overlapAmount < 0) {
        return { score: 0, overlapMin: null, overlapMax: null, overlapAmount: 0, comparable };
    }
    const widthA = aMax - aMin;
    const widthB = bMax - bMin;
    const narrower = Math.min(widthA, widthB);
    const score = narrower <= 0
        ? 100
        : Math.max(matching_config_js_1.BUDGET_MIN_OVERLAP_SCORE, Math.min(100, (100 * overlapAmount) / narrower));
    return {
        score: round(comparable ? score : score * 0.6),
        overlapMin,
        overlapMax,
        overlapAmount,
        comparable,
    };
}
/** Overlap of the two budget ranges relative to the narrower one. 0 when they don't overlap. */
function budgetScore(a, b) {
    return budgetCompatibility(a, b).score;
}
function haversineKm(c1, c2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(c2.latitude - c1.latitude);
    const dLon = toRad(c2.longitude - c1.longitude);
    const lat1 = toRad(c1.latitude);
    const lat2 = toRad(c2.latitude);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10;
}
function locationCompatibility(a, b) {
    if (!a.city || !b.city) {
        return { score: null, status: "UNKNOWN", sharedLocalities: [], distanceKm: null };
    }
    if (a.city !== b.city) {
        return { score: 0, status: "DIFFERENT_CITY", sharedLocalities: [], distanceKm: null };
    }
    const locA = (a.localities ?? []).map((l) => l.trim().toLowerCase()).filter(Boolean);
    const locB = new Set((b.localities ?? []).map((l) => l.trim().toLowerCase()).filter(Boolean));
    const sharedLocalities = [...new Set(locA.filter((l) => locB.has(l)))];
    const distanceKm = a.coordinates && b.coordinates ? haversineKm(a.coordinates, b.coordinates) : null;
    if (sharedLocalities.length > 0) {
        return { score: 100, status: "EXACT", sharedLocalities, distanceKm };
    }
    if (!locA.length || !locB.size) {
        return { score: null, status: "UNKNOWN", sharedLocalities: [], distanceKm };
    }
    if (distanceKm !== null && distanceKm <= matching_config_js_1.LOCATION_CONFIG.maxPreferredDistanceKm) {
        const ratio = 1 - distanceKm / matching_config_js_1.LOCATION_CONFIG.maxPreferredDistanceKm;
        const score = round(matching_config_js_1.LOCATION_CONFIG.sameCityNoLocalityScore +
            ratio * (matching_config_js_1.LOCATION_CONFIG.nearbyBaseScore - matching_config_js_1.LOCATION_CONFIG.sameCityNoLocalityScore));
        return { score, status: "NEARBY", sharedLocalities: [], distanceKm };
    }
    return {
        score: matching_config_js_1.LOCATION_CONFIG.sameCityNoLocalityScore,
        status: "SAME_CITY",
        sharedLocalities: [],
        distanceKm,
    };
}
function locationScore(a, b) {
    return locationCompatibility(a, b).score;
}
function moveInCompatibility(a, b, propertyAvailableFrom = null) {
    const dateA = a.profile.moveInDate;
    const dateB = propertyAvailableFrom ?? b.profile.moveInDate;
    if (!dateA || !dateB) {
        return { score: null, status: "UNKNOWN", daysApart: null };
    }
    const msA = Date.parse(dateA);
    const msB = Date.parse(dateB);
    if (Number.isNaN(msA) || Number.isNaN(msB)) {
        return { score: null, status: "UNKNOWN", daysApart: null };
    }
    const daysApart = Math.round(Math.abs(msA - msB) / 86_400_000);
    const row = matching_config_js_1.MOVE_IN_CONFIG.tolerances.find(([maxDays]) => daysApart <= maxDays);
    const score = row ? row[1] : 25;
    const status = daysApart <= 7 ? "ALIGNED" : daysApart <= 30 ? "CLOSE" : daysApart <= 60 ? "FLEXIBLE" : "FAR";
    return { score, status, daysApart };
}
function moveInScore(a, b) {
    return moveInCompatibility(a, b).score;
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
    if (category === "location")
        return locationScore(a, b);
    if (category === "moveIn")
        return moveInScore(a, b);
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
    location: "You prefer the same area",
    smokingDrinking: "Compatible smoking and drinking habits",
    guestsParties: "Similar expectations about guests, parties and noise",
    workRoutine: "Compatible work routines",
    moveIn: "Your move-in timelines align",
    food: "Compatible food habits",
    pets: "On the same page about pets",
    privacy: "Compatible privacy expectations",
    hobbies: "You share interests",
};
const CONFLICT_TEXT = {
    sleep: "Different sleep schedules",
    cleaning: "Different cleaning habits",
    budget: "Your budgets only partly overlap",
    location: "Different preferred localities",
    smokingDrinking: "Different smoking or drinking habits",
    guestsParties: "Different expectations about guests, parties or noise",
    workRoutine: "Different daily routines",
    moveIn: "Different move-in timelines",
    food: "Different food habits",
    pets: "Different views on pets",
    privacy: "Different privacy expectations",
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
    const hardConflicts = (0, hard_constraints_js_1.hardConstraintViolations)(viewer, other);
    const isEligible = hardConflicts.length === 0;
    const locDetail = locationCompatibility(viewer, other);
    const budgetDetail = budgetCompatibility(viewer, other);
    const moveInDetail = moveInCompatibility(viewer, other);
    return {
        compatibilityScore,
        isEligible,
        hardConflicts,
        breakdown,
        locationCompatibility: locDetail,
        budgetCompatibility: budgetDetail,
        moveInCompatibility: moveInDetail,
        strengths: topStrengths.map((c) => STRENGTH_TEXT[c]),
        potentialConflicts: [...new Set(conflicts)],
        explanation: buildExplanation(compatibilityScore, topStrengths),
        missingCategories,
    };
}
