import { z } from "zod";

import {
  CLEANING_FREQUENCIES,
  DRINKING_HABITS,
  FOOD_PREFERENCES,
  GUEST_FREQUENCIES,
  IMPORTANCE_LEVELS,
  NOISE_PREFERENCES,
  PARTY_FREQUENCIES,
  PET_PREFERENCES,
  PREFERENCE_KEYS,
  PRIVACY_PREFERENCES,
  ROOMMATE_GENDERS,
  SMOKING_HABITS,
  TEMPERATURE_PREFERENCES,
  WORK_MODES,
  type PreferenceKey,
} from "../../constants/lifestyle.js";

/** 24-hour "HH:mm". */
export const timeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:mm, e.g. 23:00");

const hobbies = z
  .array(z.string().trim().min(1).max(30, "Each hobby must be at most 30 characters"))
  .max(15, "Add at most 15 hobbies")
  .transform((arr) => [...new Set(arr.map((h) => h.toLowerCase()))]);

const lifestyleFields = {
  sleepTime: timeOfDay,
  wakeUpTime: timeOfDay,
  cleaningFrequency: z.enum(CLEANING_FREQUENCIES),
  smokingHabit: z.enum(SMOKING_HABITS),
  drinkingHabit: z.enum(DRINKING_HABITS),
  workMode: z.enum(WORK_MODES),
  guestFrequency: z.enum(GUEST_FREQUENCIES),
  partyFrequency: z.enum(PARTY_FREQUENCIES),
  noisePreference: z.enum(NOISE_PREFERENCES),
  petPreference: z.enum(PET_PREFERENCES),
  privacyPreference: z.enum(PRIVACY_PREFERENCES),
};

/** POST /lifestyle — full questionnaire. Temperature and hobbies are optional. */
export const createLifestyleSchema = z.strictObject({
  ...lifestyleFields,
  temperaturePreference: z.enum(TEMPERATURE_PREFERENCES).nullable().optional(),
  hobbies: hobbies.nullable().optional(),
});

/** PUT /lifestyle/me — partial update. */
export const updateLifestyleSchema = z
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
    temperaturePreference: z.enum(TEMPERATURE_PREFERENCES).nullable().optional(),
    hobbies: hobbies.nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: "Provide at least one field to update", path: [] });

export type CreateLifestyleInput = z.infer<typeof createLifestyleSchema>;
export type UpdateLifestyleInput = z.infer<typeof updateLifestyleSchema>;

/* ------------------------------------------------------------------ */
/* Roommate preferences                                                */
/* ------------------------------------------------------------------ */

/** One acceptable value, or a list of acceptable values (deduplicated). */
const oneOrMany = <T extends readonly [string, ...string[]]>(values: T) =>
  z.union([
    z.enum(values),
    z
      .array(z.enum(values))
      .min(1, "Provide at least one value")
      .max(values.length)
      .transform((arr) => [...new Set(arr)]),
  ]);

/** Allowed shape of `preferenceValue` per `preferenceKey`. */
export const PREFERENCE_VALUE_SCHEMAS: Record<PreferenceKey, z.ZodType> = {
  sleep_time: timeOfDay,
  wakeup_time: timeOfDay,
  cleaning_frequency: oneOrMany(CLEANING_FREQUENCIES),
  smoking_habit: oneOrMany(SMOKING_HABITS),
  drinking_habit: oneOrMany(DRINKING_HABITS),
  work_mode: oneOrMany(WORK_MODES),
  guest_frequency: oneOrMany(GUEST_FREQUENCIES),
  party_frequency: oneOrMany(PARTY_FREQUENCIES),
  noise_preference: oneOrMany(NOISE_PREFERENCES),
  pet_preference: oneOrMany(PET_PREFERENCES),
  privacy_preference: oneOrMany(PRIVACY_PREFERENCES),
  temperature_preference: oneOrMany(TEMPERATURE_PREFERENCES),
  food_preference: oneOrMany(FOOD_PREFERENCES),
  roommate_gender: oneOrMany(ROOMMATE_GENDERS),
  roommate_age_range: z
    .strictObject({ min: z.number().int().min(18).max(99), max: z.number().int().min(18).max(99) })
    .refine((r) => r.min <= r.max, "min must be less than or equal to max"),
};

const preferenceItem = z
  .strictObject({
    preferenceKey: z.enum(PREFERENCE_KEYS),
    preferenceValue: z.unknown(),
    importanceLevel: z.enum(IMPORTANCE_LEVELS).default("important"),
    isNonNegotiable: z.boolean().default(false),
  })
  .transform((item, ctx) => {
    const result = PREFERENCE_VALUE_SCHEMAS[item.preferenceKey].safeParse(item.preferenceValue);
    if (!result.success) {
      for (const issue of result.error.issues) {
        ctx.addIssue({
          code: "custom",
          message: `${item.preferenceKey}: ${issue.message}`,
          path: ["preferenceValue", ...issue.path],
        });
      }
      return z.NEVER;
    }
    return { ...item, preferenceValue: result.data as string | string[] | { min: number; max: number } };
  });

/** POST /lifestyle/preferences — upsert by key. */
export const savePreferencesSchema = z
  .strictObject({
    preferences: z
      .array(preferenceItem)
      .min(1, "Provide at least one preference")
      .max(PREFERENCE_KEYS.length),
  })
  .superRefine((d, ctx) => {
    const seen = new Set<string>();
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

export type SavePreferencesInput = z.infer<typeof savePreferencesSchema>;
