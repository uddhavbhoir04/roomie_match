"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isHardCompatible = void 0;
exports.budgetOverlap = budgetOverlap;
exports.satisfiesPreference = satisfiesPreference;
exports.hardConstraintViolations = hardConstraintViolations;
/**
 * Hard constraints (pure). A pair that violates any of them is never recommended,
 * in either direction. Missing data on a non-negotiable key is a violation —
 * never assumed compatible.
 */
const lifestyle_js_1 = require("../../constants/lifestyle.js");
const matching_config_js_1 = require("./matching.config.js");
const similarity_js_1 = require("./similarity.js");
function budgetOverlap(a, b) {
    const { budgetMin: aMin, budgetMax: aMax } = a.profile;
    const { budgetMin: bMin, budgetMax: bMax } = b.profile;
    if (aMin == null || aMax == null || bMin == null || bMax == null)
        return null;
    return Math.min(aMax, bMax) - Math.max(aMin, bMin);
}
/** Does `other`'s actual value satisfy `owner`'s preference for `key`? null = other's value unknown. */
function satisfiesPreference(owner, other, key) {
    const pref = owner.preferences[key];
    if (!pref)
        return true;
    const actual = (0, similarity_js_1.actualValue)(other, key);
    if (actual === null || actual === undefined)
        return null;
    if (key === "roommate_age_range") {
        const range = pref.value;
        return typeof actual === "number" && actual >= range.min && actual <= range.max;
    }
    const accepted = (0, similarity_js_1.acceptedValues)(pref.value);
    if (key === "roommate_gender")
        return accepted.includes("any") || accepted.includes(String(actual));
    if (similarity_js_1.TIME_KEYS.has(key)) {
        return accepted.some((t) => (0, similarity_js_1.timeDiffMinutes)(t, String(actual)) <= matching_config_js_1.NON_NEGOTIABLE_TIME_TOLERANCE_MINUTES);
    }
    // Someone with no temperature preference is fine with any setting.
    if (key === "temperature_preference" && actual === "no_preference")
        return true;
    return accepted.includes(String(actual));
}
/** Checks `owner`'s non-negotiables against `other`. */
function nonNegotiableViolations(owner, other) {
    const reasons = [];
    for (const key of lifestyle_js_1.PREFERENCE_KEYS) {
        const pref = owner.preferences[key];
        if (!pref?.nonNegotiable)
            continue;
        const ok = satisfiesPreference(owner, other, key);
        if (ok === null)
            reasons.push(`missing:${key}`);
        else if (!ok)
            reasons.push(`non_negotiable:${key}`);
    }
    return reasons;
}
/** All hard-constraint violations for the pair (both directions). Empty = compatible. */
function hardConstraintViolations(a, b) {
    const reasons = [];
    if (!a.city || !b.city || a.city !== b.city)
        reasons.push("different_city");
    const shared = a.localities.some((l) => b.localities.includes(l));
    if (!shared)
        reasons.push("no_shared_locality");
    const overlap = budgetOverlap(a, b);
    if (overlap === null)
        reasons.push("budget_missing");
    else if (overlap < 0)
        reasons.push("budget_no_overlap");
    const pa = a.lifestyle?.petPreference;
    const pb = b.lifestyle?.petPreference;
    if ((pa === "have_pets" && pb === "allergic") || (pa === "allergic" && pb === "have_pets")) {
        reasons.push("pet_allergy");
    }
    reasons.push(...nonNegotiableViolations(a, b), ...nonNegotiableViolations(b, a));
    return reasons;
}
const isHardCompatible = (a, b) => hardConstraintViolations(a, b).length === 0;
exports.isHardCompatible = isHardCompatible;
