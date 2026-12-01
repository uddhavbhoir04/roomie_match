import { z } from "zod";

import {
  CITIES,
  CLEANING_FREQUENCIES,
  DRINKING_HABITS,
  FOOD_PREFERENCES,
  GENDERS,
  GUEST_FREQUENCIES,
  IMPORTANCE_LEVELS,
  LOCALITIES,
  NOISE_PREFERENCES,
  PARTY_FREQUENCIES,
  PET_PREFERENCES,
  PREFERENCE_KEYS,
  PRIVACY_PREFERENCES,
  ROOM_REQUIREMENTS,
  SMOKING_HABITS,
  TEMPERATURE_PREFERENCES,
  WORK_MODES,
} from "@/constants/enums";
import { isoInDays, isoToday } from "@/lib/validation";

const choose = (what: string) => ({ error: `Choose ${what}` });
const timeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time");
const optionalText = (max: number) => z.string().trim().max(max, `Must be at most ${max} characters`);

/* Step 1 */
export const basicInfoSchema = z.object({
  age: z
    .number({ error: "Enter your age" })
    .int("Use a whole number")
    .min(18, "You must be at least 18")
    .max(99, "Enter a valid age"),
  gender: z.enum(GENDERS, choose("an option")),
  occupation: z.string().trim().min(1, "Tell us what you do").max(100, "Must be at most 100 characters"),
  companyName: optionalText(120),
  bio: optionalText(500),
  foodPreference: z.enum(FOOD_PREFERENCES, choose("your food preference")),
});

/* Step 2 */
export const MIN_BUDGET = 1000;
export const MAX_BUDGET = 500_000;
const rupees = z
  .number({ error: "Enter an amount" })
  .int("Use whole rupees")
  .min(MIN_BUDGET, "Minimum is ₹1,000")
  .max(MAX_BUDGET, "Maximum is ₹5,00,000");

export const locationBudgetSchema = z
  .object({
    city: z.string().refine((c) => CITIES.some((x) => x.value === c && x.available), "Choose an available city"),
    preferredLocalities: z.array(z.string()).min(1, "Choose at least one locality").max(10, "Choose up to 10 localities"),
    budgetMin: rupees,
    budgetMax: rupees,
    moveInDate: z
      .string()
      .min(1, "Choose a move-in date")
      .refine((d) => d >= isoToday() && d <= isoInDays(365), "Pick a date between today and one year from now"),
    roomRequirement: z.enum(ROOM_REQUIREMENTS, choose("what you're looking for")),
  })
  .refine((d) => d.budgetMin <= d.budgetMax, { message: "Maximum must be at least the minimum", path: ["budgetMax"] })
  .refine((d) => d.preferredLocalities.every((l) => (LOCALITIES[d.city] ?? []).some((x) => x.value === l)), {
    message: "Choose localities in the selected city",
    path: ["preferredLocalities"],
  });

/* Step 3 */
export const routineSchema = z.object({
  sleepTime: timeOfDay,
  wakeUpTime: timeOfDay,
  workMode: z.enum(WORK_MODES, choose("how you work")),
  noisePreference: z.enum(NOISE_PREFERENCES, choose("an option")),
});

/* Step 4 */
export const habitsSchema = z.object({
  cleaningFrequency: z.enum(CLEANING_FREQUENCIES, choose("an option")),
  smokingHabit: z.enum(SMOKING_HABITS, choose("an option")),
  drinkingHabit: z.enum(DRINKING_HABITS, choose("an option")),
  guestFrequency: z.enum(GUEST_FREQUENCIES, choose("an option")),
  partyFrequency: z.enum(PARTY_FREQUENCIES, choose("an option")),
});

/* Step 5 */
export const interestsSchema = z.object({
  petPreference: z.enum(PET_PREFERENCES, choose("an option")),
  privacyPreference: z.enum(PRIVACY_PREFERENCES, choose("an option")),
  hobbies: z.array(z.string().trim().min(1).max(30, "Keep each hobby under 30 characters")).max(15, "Pick up to 15 hobbies"),
  temperaturePreference: z.enum(TEMPERATURE_PREFERENCES).nullable(),
});

/* Step 6 */
export const MIN_PREFERENCES = 3;

export const preferenceDraftSchema = z
  .object({
    key: z.enum(PREFERENCE_KEYS),
    enabled: z.boolean(),
    /** time keys: "HH:mm"; choice keys: string[]; age range: {min,max} */
    value: z.union([z.string(), z.array(z.string()), z.object({ min: z.number(), max: z.number() })]),
    importanceLevel: z.enum(IMPORTANCE_LEVELS),
    isNonNegotiable: z.boolean(),
  })
  .superRefine((p, ctx) => {
    if (!p.enabled) return;
    if (Array.isArray(p.value) && p.value.length === 0) {
      ctx.addIssue({ code: "custom", message: "Choose at least one acceptable option", path: ["value"] });
    }
    if (typeof p.value === "object" && !Array.isArray(p.value)) {
      const { min, max } = p.value;
      if (!Number.isInteger(min) || !Number.isInteger(max) || min < 18 || max > 99 || min > max) {
        ctx.addIssue({ code: "custom", message: "Enter an age range between 18 and 99", path: ["value"] });
      }
    }
  });

export const boundariesSchema = z.object({
  preferences: z
    .array(preferenceDraftSchema)
    .refine((list) => list.filter((p) => p.enabled).length >= MIN_PREFERENCES, `Choose at least ${MIN_PREFERENCES} preferences that matter to you`),
});

export type BasicInfoValues = z.infer<typeof basicInfoSchema>;
export type LocationBudgetValues = z.infer<typeof locationBudgetSchema>;
export type RoutineValues = z.infer<typeof routineSchema>;
export type HabitsValues = z.infer<typeof habitsSchema>;
export type InterestsValues = z.infer<typeof interestsSchema>;
export type PreferenceDraft = z.infer<typeof preferenceDraftSchema>;
export type BoundariesValues = z.infer<typeof boundariesSchema>;
