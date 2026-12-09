"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TIME_KEYS = void 0;
exports.actualValue = actualValue;
exports.toMinutes = toMinutes;
exports.timeDiffMinutes = timeDiffMinutes;
exports.timeScore = timeScore;
exports.valueSimilarity = valueSimilarity;
exports.acceptedValues = acceptedValues;
const matching_config_js_1 = require("./matching.config.js");
/** Keys whose value is a time of day ("HH:mm"). */
exports.TIME_KEYS = new Set(["sleep_time", "wakeup_time"]);
/** The subject's own (actual) value for a key, or null when unknown. */
function actualValue(s, key) {
    const l = s.lifestyle;
    switch (key) {
        case "sleep_time":
            return l?.sleepTime ?? null;
        case "wakeup_time":
            return l?.wakeUpTime ?? null;
        case "cleaning_frequency":
            return l?.cleaningFrequency ?? null;
        case "smoking_habit":
            return l?.smokingHabit ?? null;
        case "drinking_habit":
            return l?.drinkingHabit ?? null;
        case "work_mode":
            return l?.workMode ?? null;
        case "guest_frequency":
            return l?.guestFrequency ?? null;
        case "party_frequency":
            return l?.partyFrequency ?? null;
        case "noise_preference":
            return l?.noisePreference ?? null;
        case "pet_preference":
            return l?.petPreference ?? null;
        case "privacy_preference":
            return l?.privacyPreference ?? null;
        case "temperature_preference":
            return l?.temperaturePreference ?? null;
        case "food_preference":
            return s.profile.foodPreference;
        case "roommate_gender":
            return s.profile.gender;
        case "roommate_age_range":
            return s.profile.age;
    }
}
/** Minutes after midnight for "HH:mm" (or "HH:mm:ss"). */
function toMinutes(time) {
    const [h, m] = time.split(":").map(Number);
    return (h ?? 0) * 60 + (m ?? 0);
}
/** Shortest distance between two times of day, across midnight (0–720). */
function timeDiffMinutes(a, b) {
    const d = Math.abs(toMinutes(a) - toMinutes(b)) % 1440;
    return Math.min(d, 1440 - d);
}
function timeScore(a, b) {
    const diff = timeDiffMinutes(a, b);
    for (const [max, score] of matching_config_js_1.TIME_DIFF_SCORES)
        if (diff <= max)
            return score;
    return 0;
}
const pairKey = (a, b) => `${a}|${b}`;
/** Similarity of two values for a key, 0–100. */
function valueSimilarity(key, a, b) {
    if (exports.TIME_KEYS.has(key))
        return timeScore(a, b);
    if (a === b)
        return 100;
    const scale = matching_config_js_1.ORDINAL_SCALES[key];
    if (scale) {
        const ia = scale.order.indexOf(a);
        const ib = scale.order.indexOf(b);
        if (ia === -1 || ib === -1)
            return 0;
        return scale.steps[Math.abs(ia - ib)] ?? 0;
    }
    const matrix = matching_config_js_1.SIMILARITY_MATRICES[key];
    if (matrix)
        return matrix[pairKey(a, b)] ?? matrix[pairKey(b, a)] ?? 0;
    return 0;
}
/** Normalises a preference value to a list of acceptable values (strings only). */
function acceptedValues(value) {
    if (typeof value === "string")
        return [value];
    if (Array.isArray(value))
        return value.filter((v) => typeof v === "string");
    return [];
}
