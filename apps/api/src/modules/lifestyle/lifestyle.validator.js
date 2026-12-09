"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.savePreferencesSchema = exports.PREFERENCE_VALUE_SCHEMAS = exports.updateLifestyleSchema = exports.createLifestyleSchema = exports.timeOfDay = void 0;
const zod_1 = require("zod");
const lifestyle_js_1 = require("../../constants/lifestyle.js");
/** 24-hour "HH:mm". */
exports.timeOfDay = zod_1.z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:mm, e.g. 23:00");
const hobbies = zod_1.z
    .array(zod_1.z.string().trim().min(1).max(30, "Each hobby must be at most 30 characters"))
    .max(15, "Add at most 15 hobbies")
    .transform((arr) => [...new Set(arr.map((h) => h.toLowerCase()))]);
const lifestyleFields = {
    sleepTime: exports.timeOfDay,
    wakeUpTime: exports.timeOfDay,
    cleaningFrequency: zod_1.z.enum(lifestyle_js_1.CLEANING_FREQUENCIES),
    smokingHabit: zod_1.z.enum(lifestyle_js_1.SMOKING_HABITS),
    drinkingHabit: zod_1.z.enum(lifestyle_js_1.DRINKING_HABITS),
    workMode: zod_1.z.enum(lifestyle_js_1.WORK_MODES),
    guestFrequency: zod_1.z.enum(lifestyle_js_1.GUEST_FREQUENCIES),
    partyFrequency: zod_1.z.enum(lifestyle_js_1.PARTY_FREQUENCIES),
    noisePreference: zod_1.z.enum(lifestyle_js_1.NOISE_PREFERENCES),
    petPreference: zod_1.z.enum(lifestyle_js_1.PET_PREFERENCES),
    privacyPreference: zod_1.z.enum(lifestyle_js_1.PRIVACY_PREFERENCES),
};
/** POST /lifestyle — full questionnaire. Temperature and hobbies are optional. */
exports.createLifestyleSchema = zod_1.z.strictObject({
    ...lifestyleFields,
    temperaturePreference: zod_1.z.enum(lifestyle_js_1.TEMPERATURE_PREFERENCES).nullable().optional(),
    hobbies: hobbies.nullable().optional(),
});
/** PUT /lifestyle/me — partial update. */
exports.updateLifestyleSchema = zod_1.z
    .strictObject({
    sleepTime: lifestyleFields.sleepTime.optional(),
    wakeUpTime: lifestyleFields.wakeUpTime.optional(),
    cleaningFrequency: lifestyleFields.cleaningFrequency.optional(),
    smokingHabit: lifestyleFields.smokingHabit.optional(),
    drinkingHabit: lifestyleFields.drinkingHabit.optional(),
    workMode: lifestyleFields.workMode.optional(),
    guestFrequency: lifestyleFields.guestFrequency.optional(),
    partyFrequency: lifestyleFields.partyFrequency.optional(),
    noisePreference: lifestyleFields.noisePreference.optional(),
    petPreference: lifestyleFields.petPreference.optional(),
    privacyPreference: lifestyleFields.privacyPreference.optional(),
    temperaturePreference: zod_1.z.enum(lifestyle_js_1.TEMPERATURE_PREFERENCES).nullable().optional(),
    hobbies: hobbies.nullable().optional(),
})
    .refine((d) => Object.keys(d).length > 0, { message: "Provide at least one field to update", path: [] });
/* ------------------------------------------------------------------ */
/* Roommate preferences                                                */
/* ------------------------------------------------------------------ */
/** One acceptable value, or a list of acceptable values (deduplicated). */
const oneOrMany = (values) => zod_1.z.union([
    zod_1.z.enum(values),
    zod_1.z
        .array(zod_1.z.enum(values))
        .min(1, "Provide at least one value")
        .max(values.length)
        .transform((arr) => [...new Set(arr)]),
]);
/** Allowed shape of `preferenceValue` per `preferenceKey`. */
exports.PREFERENCE_VALUE_SCHEMAS = {
    sleep_time: exports.timeOfDay,
    wakeup_time: exports.timeOfDay,
    cleaning_frequency: oneOrMany(lifestyle_js_1.CLEANING_FREQUENCIES),
    smoking_habit: oneOrMany(lifestyle_js_1.SMOKING_HABITS),
    drinking_habit: oneOrMany(lifestyle_js_1.DRINKING_HABITS),
    work_mode: oneOrMany(lifestyle_js_1.WORK_MODES),
    guest_frequency: oneOrMany(lifestyle_js_1.GUEST_FREQUENCIES),
    party_frequency: oneOrMany(lifestyle_js_1.PARTY_FREQUENCIES),
    noise_preference: oneOrMany(lifestyle_js_1.NOISE_PREFERENCES),
    pet_preference: oneOrMany(lifestyle_js_1.PET_PREFERENCES),
    privacy_preference: oneOrMany(lifestyle_js_1.PRIVACY_PREFERENCES),
    temperature_preference: oneOrMany(lifestyle_js_1.TEMPERATURE_PREFERENCES),
    food_preference: oneOrMany(lifestyle_js_1.FOOD_PREFERENCES),
    roommate_gender: oneOrMany(lifestyle_js_1.ROOMMATE_GENDERS),
    roommate_age_range: zod_1.z
        .strictObject({ min: zod_1.z.number().int().min(18).max(99), max: zod_1.z.number().int().min(18).max(99) })
        .refine((r) => r.min <= r.max, "min must be less than or equal to max"),
};
const preferenceItem = zod_1.z
    .strictObject({
    preferenceKey: zod_1.z.enum(lifestyle_js_1.PREFERENCE_KEYS),
    preferenceValue: zod_1.z.unknown(),
    importanceLevel: zod_1.z.enum(lifestyle_js_1.IMPORTANCE_LEVELS).default("important"),
    isNonNegotiable: zod_1.z.boolean().default(false),
})
    .transform((item, ctx) => {
    const result = exports.PREFERENCE_VALUE_SCHEMAS[item.preferenceKey].safeParse(item.preferenceValue);
    if (!result.success) {
        for (const issue of result.error.issues) {
            ctx.addIssue({
                code: "custom",
                message: `${item.preferenceKey}: ${issue.message}`,
                path: ["preferenceValue", ...issue.path],
            });
        }
        return zod_1.z.NEVER;
    }
    return { ...item, preferenceValue: result.data };
});
/** POST /lifestyle/preferences — upsert by key. */
exports.savePreferencesSchema = zod_1.z
    .strictObject({
    preferences: zod_1.z
        .array(preferenceItem)
        .min(1, "Provide at least one preference")
        .max(lifestyle_js_1.PREFERENCE_KEYS.length),
})
    .superRefine((d, ctx) => {
    const seen = new Set();
    d.preferences.forEach((p, i) => {
        if (seen.has(p.preferenceKey)) {
            ctx.addIssue({
                code: "custom",
                message: `Duplicate preferenceKey "${p.preferenceKey}"`,
                path: ["preferences", i, "preferenceKey"],
            });
        }
        seen.add(p.preferenceKey);
    });
});
