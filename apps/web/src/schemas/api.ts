import { z } from "zod";

import {
  CLEANING_FREQUENCIES,
  DRINKING_HABITS,
  FOOD_PREFERENCES,
  GENDERS,
  GUEST_FREQUENCIES,
  IMPORTANCE_LEVELS,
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

/**
 * Runtime validation of API responses (contract: apps/api/README.md).
 * If the backend changes shape, requests fail loudly with CONTRACT_ERROR instead of rendering garbage.
 */

export const userSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  role: z.string(),
  accountStatus: z.string(),
  isEmailVerified: z.boolean(),
  isPhoneVerified: z.boolean(),
  createdAt: z.string(),
});

export const sessionSchema = z.object({
  user: userSchema,
  accessToken: z.string().min(1),
  tokenType: z.literal("Bearer"),
  expiresIn: z.number(),
});

export const logoutSchema = z.object({ sessionRevoked: z.boolean(), note: z.string() });

const nullableEnum = <T extends readonly [string, ...string[]]>(values: T) => z.enum(values).nullable();

export const profileSchema = z.object({
  userId: z.string(),
  fullName: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  profileImage: z.string().nullable(),
  age: z.number().nullable(),
  gender: nullableEnum(GENDERS),
  occupation: z.string().nullable(),
  companyName: z.string().nullable(),
  bio: z.string().nullable(),
  foodPreference: nullableEnum(FOOD_PREFERENCES),
  roomRequirement: nullableEnum(ROOM_REQUIREMENTS),
  moveInDate: z.string().nullable(),
  budgetMin: z.number().nullable(),
  budgetMax: z.number().nullable(),
  currency: z.literal("INR"),
  city: z.string().nullable(),
  preferredLocalities: z.array(z.string()),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  profileCompletionPercentage: z.number(),
  updatedAt: z.string().nullable(),
});

export const sectionKeySchema = z.enum(["basic_profile", "budget", "location", "lifestyle", "preferences"]);

export const completionSchema = z.object({
  completionPercentage: z.number(),
  completedSections: z.array(sectionKeySchema),
  missingSections: z.array(sectionKeySchema),
  sections: z.array(
    z.object({
      key: sectionKeySchema,
      label: z.string(),
      weight: z.number(),
      completed: z.boolean(),
      missingFields: z.array(z.string()),
    }),
  ),
});

export const lifestyleSchema = z.object({
  sleepTime: z.string().nullable(),
  wakeUpTime: z.string().nullable(),
  cleaningFrequency: nullableEnum(CLEANING_FREQUENCIES),
  smokingHabit: nullableEnum(SMOKING_HABITS),
  drinkingHabit: nullableEnum(DRINKING_HABITS),
  workMode: nullableEnum(WORK_MODES),
  guestFrequency: nullableEnum(GUEST_FREQUENCIES),
  partyFrequency: nullableEnum(PARTY_FREQUENCIES),
  noisePreference: nullableEnum(NOISE_PREFERENCES),
  petPreference: nullableEnum(PET_PREFERENCES),
  privacyPreference: nullableEnum(PRIVACY_PREFERENCES),
  temperaturePreference: nullableEnum(TEMPERATURE_PREFERENCES),
  hobbies: z.array(z.string()),
  updatedAt: z.string().nullable(),
});

export const preferenceValueSchema = z.union([
  z.string(),
  z.array(z.string()),
  z.object({ min: z.number(), max: z.number() }),
]);

export const preferenceSchema = z.object({
  preferenceKey: z.enum(PREFERENCE_KEYS),
  preferenceValue: preferenceValueSchema,
  importanceLevel: z.enum(IMPORTANCE_LEVELS),
  isNonNegotiable: z.boolean(),
  updatedAt: z.string().nullable(),
});

export const userEnvelope = z.object({ user: userSchema });
export const profileEnvelope = z.object({ profile: profileSchema });
export const lifestyleEnvelope = z.object({ lifestyle: lifestyleSchema });
export const preferencesEnvelope = z.object({ preferences: z.array(preferenceSchema) });

export type User = z.infer<typeof userSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type Completion = z.infer<typeof completionSchema>;
export type SectionKey = z.infer<typeof sectionKeySchema>;
export type Lifestyle = z.infer<typeof lifestyleSchema>;
export type Preference = z.infer<typeof preferenceSchema>;
export type PreferenceValue = z.infer<typeof preferenceValueSchema>;
